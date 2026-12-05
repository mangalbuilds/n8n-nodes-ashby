import type {
  IDataObject,
  IExecuteFunctions,
  IHttpRequestOptions,
  JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

const ASHBY_BASE_URL = 'https://api.ashbyhq.com';

export interface AshbyApiResponse extends IDataObject {
  success?: boolean;
  results?: IDataObject | IDataObject[];
  moreDataAvailable?: boolean;
  nextCursor?: string;
  errors?: string[];
  errorInfo?: IDataObject;
}

/**
 * Execute a POST request against the Ashby API using configured credentials.
 * Never logs credentials or candidate PII.
 */
export async function ashbyApiRequest(
  this: IExecuteFunctions,
  endpoint: string,
  body: IDataObject = {},
): Promise<AshbyApiResponse> {
  const options: IHttpRequestOptions = {
    method: 'POST',
    url: `${ASHBY_BASE_URL}/${endpoint}`,
    body,
    json: true,
  };

  try {
    const response = (await this.helpers.httpRequestWithAuthentication.call(
      this,
      'ashbyApi',
      options,
    )) as AshbyApiResponse;

    if (response && response.success === false) {
      const message =
        response.errors?.join('; ') ||
        (response.errorInfo?.message as string) ||
        `Ashby API returned an error for ${endpoint}`;
      throw new NodeApiError(this.getNode(), response as JsonObject, { message });
    }

    return response;
  } catch (error) {
    if (error instanceof NodeApiError) {
      throw error;
    }
    throw new NodeApiError(this.getNode(), error as JsonObject);
  }
}

/**
 * Fetch paginated items from an Ashby list endpoint using cursor-based pagination.
 */
export async function ashbyApiRequestAllItems(
  this: IExecuteFunctions,
  endpoint: string,
  body: IDataObject = {},
  returnAll = false,
  limit = 50,
): Promise<IDataObject[]> {
  const results: IDataObject[] = [];
  let cursor: string | undefined;
  let moreDataAvailable = true;

  while (moreDataAvailable) {
    const requestBody: IDataObject = {
      ...body,
      limit: returnAll ? 100 : Math.min(limit - results.length, 100),
    };
    if (cursor) {
      requestBody.cursor = cursor;
    }

    const response = await ashbyApiRequest.call(this, endpoint, requestBody);
    const pageItems = Array.isArray(response.results) ? response.results : [];
    results.push(...pageItems);

    moreDataAvailable = Boolean(response.moreDataAvailable && response.nextCursor);
    cursor = response.nextCursor;

    if (!returnAll && results.length >= limit) {
      return results.slice(0, limit);
    }
  }

  return results;
}
