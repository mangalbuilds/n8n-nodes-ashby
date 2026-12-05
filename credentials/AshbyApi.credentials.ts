import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

/**
 * Ashby API credentials using HTTP Basic Authentication.
 * Per Ashby's API specification, the API key is passed as the Basic Auth
 * username with an empty password.
 */
export class AshbyApi implements ICredentialType {
  name = 'ashbyApi';
  displayName = 'Ashby API';
  documentationUrl = 'https://developers.ashbyhq.com/';

  properties: INodeProperties[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      description: 'Your Ashby API key from Ashby Admin > Integrations > API Keys.',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      auth: {
        username: '={{$credentials.apiKey}}',
        password: '',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: 'https://api.ashbyhq.com',
      url: '/job.list',
      method: 'POST',
      body: { limit: 1 },
    },
  };
}
