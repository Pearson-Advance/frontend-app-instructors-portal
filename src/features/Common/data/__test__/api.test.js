import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { getClassesByInstructor, getOfferingRuns, getOfferingRunDetail } from 'features/Common/data/api';
import { defaultParamsService } from 'features/constants';

jest.mock('@edx/frontend-platform/auth', () => ({
  getAuthenticatedHttpClient: jest.fn(),
}));

jest.mock('@edx/frontend-platform', () => ({
  getConfig: jest.fn(() => ({
    LMS_BASE_URL: 'http://localhost:18000',
    COURSE_OPERATIONS_API_V2_BASE_URL: 'http://localhost:18000/pearson_course_operation/api/v2',
  })),
}));

describe('Common api services', () => {
  const COURSE_OPERATIONS_API_V2 = 'http://localhost:18000/pearson_course_operation/api/v2';

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should call getClassesByInstructor with the correct parameters', () => {
    const httpClientMock = {
      get: jest.fn(),
    };

    const instructor = 'instructor01';

    getAuthenticatedHttpClient.mockReturnValue(httpClientMock);

    getClassesByInstructor(instructor);

    expect(getAuthenticatedHttpClient).toHaveBeenCalledTimes(1);
    expect(getAuthenticatedHttpClient).toHaveBeenCalledWith();

    expect(httpClientMock.get).toHaveBeenCalledTimes(1);
    expect(httpClientMock.get).toHaveBeenCalledWith(
      `${COURSE_OPERATIONS_API_V2}/classes/`,
      {
        params: {
          instructor,
          ...defaultParamsService,
        },
      },
    );
  });

  test('should call getOfferingRuns scoped to the institution without pagination', () => {
    const httpClientMock = { get: jest.fn() };
    getAuthenticatedHttpClient.mockReturnValue(httpClientMock);

    getOfferingRuns(1, { name: 'fall' });

    expect(httpClientMock.get).toHaveBeenCalledWith(
      `${COURSE_OPERATIONS_API_V2}/offering-runs/`,
      { params: { institution_id: 1, limit: false, name: 'fall' } },
    );
  });

  test('should call getOfferingRunDetail with the session id and institution', () => {
    const httpClientMock = { get: jest.fn() };
    getAuthenticatedHttpClient.mockReturnValue(httpClientMock);

    getOfferingRunDetail(1, 7);

    expect(httpClientMock.get).toHaveBeenCalledWith(
      `${COURSE_OPERATIONS_API_V2}/offering-runs/7/`,
      { params: { institution_id: 1 } },
    );
  });
});
