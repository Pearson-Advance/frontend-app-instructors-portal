import { logError } from '@edx/frontend-platform/logging';
import { camelCaseObject } from '@edx/frontend-platform';
import { sortAlphabetically } from 'react-paragon-topaz';

import {
  updateRequestAllClassStatus,
  updateAllClasses,
  updateAllCourses,
  updateRequestAllCoursesStatus,
  updateAllSessions,
  updateRequestAllSessionsStatus,
} from 'features/Common/data/slice';
import { getClassesByInstructor, getCoursesByInstructor, getOfferingRuns } from 'features/Common/data/api';

import { RequestStatus } from 'features/constants';

/* Fetch all classes by instructor username with optional filters without pagination.
 *
 * @param {string} username - The username of the instructor.
 * @param {Object} [options={}] - Optional parameters.
 * @param {boolean} [options.limit=false] - Determines if the pagination is required, true if need pagination
 *
 * @returns {Promise} - A promise that resolves to the response from the API.
 */

function fetchAllClassesData(userName, options = {}) {
  return async (dispatch) => {
    dispatch(updateRequestAllClassStatus(RequestStatus.LOADING));

    try {
      const response = camelCaseObject(
        await getClassesByInstructor(userName, options),
      );
      const sortedData = sortAlphabetically(response.data, 'className');

      dispatch(updateAllClasses(sortedData));
      dispatch(updateRequestAllClassStatus(RequestStatus.SUCCESS));
    } catch (error) {
      dispatch(updateRequestAllClassStatus(RequestStatus.ERROR));
      logError(error);
    }
  };
}

/*
 * Fetch all courses by instructor username with optional filters without pagination.
 *
 * @param {string} username - The username of the instructor.
 * @param {Object} [options={}] - Optional parameters.
 * @param {boolean} [options.limit=false] - Determines if the pagination is required, true if need pagination
 *
 * @returns {Promise} - A promise that resolves to the response from the API.
 */
function fetchAllCourses(userName, options = {}) {
  return async (dispatch) => {
    dispatch(updateRequestAllCoursesStatus(RequestStatus.LOADING));

    try {
      const response = camelCaseObject(
        await getCoursesByInstructor(userName, options),
      );
      dispatch(updateAllCourses(response.data));
      dispatch(updateRequestAllCoursesStatus(RequestStatus.SUCCESS));
    } catch (error) {
      dispatch(updateRequestAllCoursesStatus(RequestStatus.ERROR));
      logError(error);
    }
  };
}

/*
 * Fetch all the sessions (Offering Runs) of an institution without pagination.
 * Callers must only dispatch it when the Sessions feature is enabled (see `useProgramsAccess`).
 *
 * @param {number|string} institutionId - The institution the sessions belong to.
 * @param {Object} [options={}] - Optional parameters.
 */
function fetchAllSessions(institutionId, options = {}) {
  return async (dispatch) => {
    dispatch(updateRequestAllSessionsStatus(RequestStatus.LOADING));

    try {
      const response = camelCaseObject(await getOfferingRuns(institutionId, options));
      const sessions = Array.isArray(response.data) ? response.data : (response.data?.results || []);

      dispatch(updateAllSessions(sortAlphabetically(sessions, 'name')));
    } catch (error) {
      dispatch(updateRequestAllSessionsStatus(RequestStatus.ERROR));
      logError(error);
    }
  };
}

export {
  fetchAllClassesData,
  fetchAllCourses,
  fetchAllSessions,
};
