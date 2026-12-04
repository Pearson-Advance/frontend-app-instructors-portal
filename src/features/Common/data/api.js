import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { getConfig } from '@edx/frontend-platform';

import { defaultParamsService } from 'features/constants';

/* Fetch classes by instructor username with optional filters and pagination.
 *
 * @param {string} username - The username of the instructor.
 * @param {Object} [options={}] - Optional parameters.
 * @param {boolean} [options.limit=false] - Determines if the pagination is required, true if need pagination
 * @param {string} [options.page=''] - The page number for page pagination.
 *
 * @returns {Promise} - A promise that resolves to the response from the API.
 */

function getClassesByInstructor(userName, options = {}) {
  const params = {
    instructor: userName,
    ...defaultParamsService,
    ...options,
  };

  return getAuthenticatedHttpClient().get(
    `${getConfig().COURSE_OPERATIONS_API_V2_BASE_URL}/classes/`,
    { params },
  );
}

/*
 * Fetch courses by instructor username with optional filters and pagination.
 *
 * @param {string} username - The username of the instructor.
 * @param {Object} [options={}] - Optional parameters.
 * @param {boolean} [options.limit=false] - Determines if the pagination is required, true if need pagination
 * @param {string} [options.page=''] - The page number for page pagination.
 *
 * @returns {Promise} - A promise that resolves to the response from the API.
 */
function getCoursesByInstructor(userName, options = {}) {
  const params = {
    instructor: userName,
    ...defaultParamsService,
    ...options,
  };

  return getAuthenticatedHttpClient().get(
    `${getConfig().COURSE_OPERATIONS_API_V2_BASE_URL}/courses/`,
    { params },
  );
}

/*
 * Fetch the sessions (Offering Runs) visible to the user in an institution.
 *
 * @param {number|string} institutionId - The institution the sessions belong to.
 * @param {Object} [options={}] - Optional parameters, e.g. `name` for a partial-match search.
 *
 * @returns {Promise} - A promise that resolves to the response from the API.
 */
function getOfferingRuns(institutionId, options = {}) {
  const params = {
    institution_id: institutionId,
    limit: false,
    ...options,
  };

  return getAuthenticatedHttpClient().get(
    `${getConfig().COURSE_OPERATIONS_API_V2_BASE_URL}/offering-runs/`,
    { params },
  );
}

/*
 * Fetch the detail of a session (Offering Run).
 *
 * @param {number|string} institutionId - The institution the session belongs to.
 * @param {number|string} offeringRunId - The session ID.
 *
 * @returns {Promise} - A promise that resolves to the response from the API.
 */
function getOfferingRunDetail(institutionId, offeringRunId) {
  return getAuthenticatedHttpClient().get(
    `${getConfig().COURSE_OPERATIONS_API_V2_BASE_URL}/offering-runs/${offeringRunId}/`,
    { params: { institution_id: institutionId } },
  );
}

export {
  getClassesByInstructor,
  getCoursesByInstructor,
  getOfferingRuns,
  getOfferingRunDetail,
};
