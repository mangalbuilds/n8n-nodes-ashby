import type {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { ashbyApiRequest, ashbyApiRequestAllItems } from './GenericFunctions';

/**
 * Unofficial n8n community node for the Ashby ATS platform.
 */
export class Ashby implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'Ashby',
    name: 'ashby',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: 'Interact with the Ashby ATS API (unofficial community node)',
    defaults: {
      name: 'Ashby',
    },
    inputs: ['main'],
    outputs: ['main'],
    credentials: [
      {
        name: 'ashbyApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Application', value: 'application' },
          { name: 'Candidate', value: 'candidate' },
          { name: 'Job', value: 'job' },
          { name: 'Public Job Board', value: 'jobPosting' },
        ],
        default: 'job',
      },
      // Operations
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['job'] } },
        options: [
          { name: 'Get', value: 'get', action: 'Get a job' },
          { name: 'Get Many', value: 'getMany', action: 'Get many jobs' },
        ],
        default: 'getMany',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['candidate'] } },
        options: [
          { name: 'Get', value: 'get', action: 'Get a candidate' },
          { name: 'Get Many', value: 'getMany', action: 'Get many candidates' },
          { name: 'Search', value: 'search', action: 'Search candidates' },
        ],
        default: 'getMany',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['application'] } },
        options: [
          { name: 'Get', value: 'get', action: 'Get an application' },
          { name: 'Get Many', value: 'getMany', action: 'Get many applications' },
        ],
        default: 'getMany',
      },
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['jobPosting'] } },
        options: [
          {
            name: 'Get Job Postings',
            value: 'getJobPostings',
            action: 'Get public job postings',
          },
        ],
        default: 'getJobPostings',
      },
      // ID fields for Get operations
      {
        displayName: 'Job ID',
        name: 'jobId',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['job'], operation: ['get'] } },
        description: 'The UUID of the job to retrieve',
      },
      {
        displayName: 'Candidate ID',
        name: 'candidateId',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['candidate'], operation: ['get'] } },
        description: 'The UUID of the candidate to retrieve',
      },
      {
        displayName: 'Application ID',
        name: 'applicationId',
        type: 'string',
        required: true,
        default: '',
        displayOptions: { show: { resource: ['application'], operation: ['get'] } },
        description: 'The UUID of the application to retrieve',
      },
      // Candidate Search fields
      {
        displayName: 'Email',
        name: 'email',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['candidate'], operation: ['search'] } },
        description: 'Filter candidates by email address',
      },
      {
        displayName: 'Name',
        name: 'name',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['candidate'], operation: ['search'] } },
        description: 'Filter candidates by name',
      },
      // Pagination fields for Get Many / Get Job Postings
      {
        displayName: 'Return All',
        name: 'returnAll',
        type: 'boolean',
        default: false,
        displayOptions: {
          show: {
            operation: ['getMany', 'getJobPostings'],
          },
        },
        description: 'Whether to return all results or only up to a given limit',
      },
      {
        displayName: 'Limit',
        name: 'limit',
        type: 'number',
        typeOptions: { minValue: 1, maxValue: 100 },
        default: 50,
        displayOptions: {
          show: {
            operation: ['getMany', 'getJobPostings'],
            returnAll: [false],
          },
        },
        description: 'Max number of results to return',
      },
      // Optional filters
      {
        displayName: 'Filters',
        name: 'filters',
        type: 'collection',
        placeholder: 'Add Filter',
        default: {},
        displayOptions: {
          show: {
            resource: ['job', 'application', 'jobPosting'],
            operation: ['getMany', 'getJobPostings'],
          },
        },
        options: [
          {
            displayName: 'Include Archived',
            name: 'includeArchived',
            type: 'boolean',
            default: false,
            displayOptions: { show: { '/resource': ['job'] } },
          },
          {
            displayName: 'Job ID',
            name: 'jobId',
            type: 'string',
            default: '',
            displayOptions: { show: { '/resource': ['application'] } },
          },
          {
            displayName: 'Status',
            name: 'status',
            type: 'string',
            default: '',
            displayOptions: { show: { '/resource': ['application'] } },
          },
          {
            displayName: 'Listed Only',
            name: 'listedOnly',
            type: 'boolean',
            default: true,
            displayOptions: { show: { '/resource': ['jobPosting'] } },
          },
          {
            displayName: 'Location',
            name: 'location',
            type: 'string',
            default: '',
            displayOptions: { show: { '/resource': ['jobPosting'] } },
          },
          {
            displayName: 'Department',
            name: 'department',
            type: 'string',
            default: '',
            displayOptions: { show: { '/resource': ['jobPosting'] } },
          },
        ],
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const resource = this.getNodeParameter('resource', i) as string;
        const operation = this.getNodeParameter('operation', i) as string;

        let responseData: IDataObject | IDataObject[];

        if (operation === 'get') {
          const endpointMap: Record<string, { endpoint: string; param: string; bodyKey: string }> = {
            job: { endpoint: 'job.info', param: 'jobId', bodyKey: 'id' },
            candidate: { endpoint: 'candidate.info', param: 'candidateId', bodyKey: 'id' },
            application: {
              endpoint: 'application.info',
              param: 'applicationId',
              bodyKey: 'applicationId',
            },
          };
          const cfg = endpointMap[resource];
          if (!cfg) {
            throw new NodeOperationError(this.getNode(), `Unsupported get resource: ${resource}`, {
              itemIndex: i,
            });
          }
          const idValue = this.getNodeParameter(cfg.param, i) as string;
          const res = await ashbyApiRequest.call(this, cfg.endpoint, { [cfg.bodyKey]: idValue });
          responseData = (res.results as IDataObject) ?? {};
        } else if (operation === 'search' && resource === 'candidate') {
          const email = this.getNodeParameter('email', i, '') as string;
          const name = this.getNodeParameter('name', i, '') as string;
          const body: IDataObject = {};
          if (email) body.email = email;
          if (name) body.name = name;
          const res = await ashbyApiRequest.call(this, 'candidate.search', body);
          responseData = Array.isArray(res.results) ? res.results : [];
        } else if (operation === 'getMany' || operation === 'getJobPostings') {
          const listEndpointMap: Record<string, string> = {
            job: 'job.list',
            candidate: 'candidate.list',
            application: 'application.list',
            jobPosting: 'jobPosting.list',
          };
          const endpoint = listEndpointMap[resource];
          if (!endpoint) {
            throw new NodeOperationError(
              this.getNode(),
              `Unsupported list resource: ${resource}`,
              { itemIndex: i },
            );
          }
          const returnAll = this.getNodeParameter('returnAll', i, false) as boolean;
          const limit = returnAll ? 100 : (this.getNodeParameter('limit', i, 50) as number);
          const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
          const cleanFilters: IDataObject = {};
          for (const [k, v] of Object.entries(filters)) {
            if (v !== '' && v !== undefined && v !== null) {
              cleanFilters[k] = v;
            }
          }
          responseData = await ashbyApiRequestAllItems.call(
            this,
            endpoint,
            cleanFilters,
            returnAll,
            limit,
          );
        } else {
          throw new NodeOperationError(
            this.getNode(),
            `Unsupported operation "${resource}.${operation}"`,
            { itemIndex: i },
          );
        }

        const executionData = this.helpers.constructExecutionMetaData(
          this.helpers.returnJsonArray(responseData),
          { itemData: { item: i } },
        );
        returnData.push(...executionData);
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            json: { error: (error as Error).message },
            pairedItem: { item: i },
          });
          continue;
        }
        throw error;
      }
    }

    return [returnData];
  }
}
