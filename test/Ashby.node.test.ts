import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { Ashby } from '../nodes/Ashby/Ashby.node';
import { AshbyApi } from '../credentials/AshbyApi.credentials';

function createMockExecuteFunctions(
  params: Record<string, unknown>,
  httpMock: jest.Mock,
): IExecuteFunctions {
  return {
    getInputData: () => [{ json: {} }],
    getNode: () => ({ name: 'Ashby', type: 'n8n-nodes-ashby.ashby' } as never),
    getNodeParameter: (name: string, _index: number, fallback?: unknown) =>
      name in params ? params[name] : fallback,
    continueOnFail: () => false,
    helpers: {
      httpRequestWithAuthentication: httpMock,
      returnJsonArray: (data: IDataObject | IDataObject[]) =>
        (Array.isArray(data) ? data : [data]).map((json) => ({ json })),
      constructExecutionMetaData: (items: Array<{ json: IDataObject }>) => items,
    },
  } as unknown as IExecuteFunctions;
}

describe('n8n-nodes-ashby', () => {
  it('defines Ashby node metadata and AshbyApi Basic Auth credentials', () => {
    const node = new Ashby();
    expect(node.description.name).toBe('ashby');
    expect(node.description.credentials?.[0].name).toBe('ashbyApi');

    const creds = new AshbyApi();
    expect(creds.name).toBe('ashbyApi');
    expect(creds.authenticate.type).toBe('generic');
    expect(creds.test.request.baseURL).toBe('https://api.ashbyhq.com');
  });

  it('executes job.get via job.info', async () => {
    const httpMock = jest.fn().mockResolvedValue({
      success: true,
      results: { id: 'job-123', title: 'AI Product Manager' },
    });
    const ctx = createMockExecuteFunctions(
      { resource: 'job', operation: 'get', jobId: 'job-123' },
      httpMock,
    );

    const node = new Ashby();
    const [output] = await node.execute.call(ctx);

    expect(httpMock).toHaveBeenCalledWith(
      'ashbyApi',
      expect.objectContaining({
        method: 'POST',
        url: 'https://api.ashbyhq.com/job.info',
        body: { id: 'job-123' },
      }),
    );
    expect(output[0].json).toEqual({ id: 'job-123', title: 'AI Product Manager' });
  });

  it('executes job.getMany with cursor pagination', async () => {
    const httpMock = jest
      .fn()
      .mockResolvedValueOnce({
        success: true,
        results: [{ id: 'job-1' }],
        moreDataAvailable: true,
        nextCursor: 'cursor-2',
      })
      .mockResolvedValueOnce({
        success: true,
        results: [{ id: 'job-2' }],
        moreDataAvailable: false,
      });

    const ctx = createMockExecuteFunctions(
      { resource: 'job', operation: 'getMany', returnAll: true, filters: {} },
      httpMock,
    );

    const node = new Ashby();
    const [output] = await node.execute.call(ctx);

    expect(httpMock).toHaveBeenCalledTimes(2);
    expect(output).toHaveLength(2);
    expect(output.map((item) => item.json.id)).toEqual(['job-1', 'job-2']);
  });

  it('executes candidate.search via candidate.search', async () => {
    const httpMock = jest.fn().mockResolvedValue({
      success: true,
      results: [{ id: 'cand-1', name: 'Jane Doe' }],
    });
    const ctx = createMockExecuteFunctions(
      { resource: 'candidate', operation: 'search', email: 'jane@example.com', name: '' },
      httpMock,
    );

    const node = new Ashby();
    const [output] = await node.execute.call(ctx);

    expect(httpMock).toHaveBeenCalledWith(
      'ashbyApi',
      expect.objectContaining({
        url: 'https://api.ashbyhq.com/candidate.search',
        body: { email: 'jane@example.com' },
      }),
    );
    expect(output[0].json.id).toBe('cand-1');
  });

  it('executes jobPosting.getJobPostings via jobPosting.list', async () => {
    const httpMock = jest.fn().mockResolvedValue({
      success: true,
      results: [{ id: 'posting-1', title: 'Founding Engineer' }],
      moreDataAvailable: false,
    });
    const ctx = createMockExecuteFunctions(
      {
        resource: 'jobPosting',
        operation: 'getJobPostings',
        returnAll: false,
        limit: 10,
        filters: { listedOnly: true },
      },
      httpMock,
    );

    const node = new Ashby();
    const [output] = await node.execute.call(ctx);

    expect(output[0].json.id).toBe('posting-1');
  });

  it('throws NodeApiError when Ashby returns success: false', async () => {
    const httpMock = jest.fn().mockResolvedValue({
      success: false,
      errors: ['missing_permissions: jobsRead'],
    });
    const ctx = createMockExecuteFunctions(
      { resource: 'job', operation: 'get', jobId: 'job-123' },
      httpMock,
    );

    const node = new Ashby();
    await expect(node.execute.call(ctx)).rejects.toThrow('missing_permissions: jobsRead');
  });
});
