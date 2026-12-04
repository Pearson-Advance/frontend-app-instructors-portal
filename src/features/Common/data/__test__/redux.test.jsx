import MockAdapter from 'axios-mock-adapter';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { initializeMockApp } from '@edx/frontend-platform/testing';

import { initializeStore } from 'store';
import { executeThunk } from 'test-utils';
import { fetchAllClassesData, fetchAllCourses, fetchAllSessions } from 'features/Common/data';

let axiosMock;
let store;

describe('Common redux actions', () => {
  beforeEach(() => {
    initializeMockApp({
      authenticatedUser: {
        userId: 1,
        username: 'testuser',
        administrator: true,
        roles: [],
      },
    });

    axiosMock = new MockAdapter(getAuthenticatedHttpClient());
    store = initializeStore();
  });

  afterEach(() => {
    axiosMock.reset();
  });

  describe('Classes', () => {
    test('Should successful fetch classes data', async () => {
      const classesApiUrl = `${process.env.COURSE_OPERATIONS_API_V2_BASE_URL}/classes/`;
      const mockResponse = [
        {
          classId: 'ccx-v1:demo+demo1+2020+ccx1',
          className: 'ccx 1',
          masterCourseName: 'Demo Course 1',
          instructors: [],
          numberOfStudents: 0,
          numberOfPendingStudents: 0,
          maxStudents: 20,
          startDate: '2024-01-23T21:50:51Z',
          endDate: null,
        },
      ];
      const instructor = 'instructor01';
      axiosMock.onGet(classesApiUrl)
        .reply(200, mockResponse);

      expect(store.getState().common.allClasses.status)
        .toEqual('initial');

      await executeThunk(fetchAllClassesData(instructor), store.dispatch, store.getState);

      expect(store.getState().common.allClasses.data)
        .toEqual(mockResponse);

      expect(store.getState().common.allClasses.status)
        .toEqual('success');
    });

    test('Should fail fetch classes data', async () => {
      const classesApiUrl = `${process.env.COURSE_OPERATIONS_API_V2_BASE_URL}/classes/`;
      const instructor = 'instructor01';
      axiosMock.onGet(classesApiUrl)
        .reply(500);

      expect(store.getState().common.allClasses.status)
        .toEqual('initial');

      await executeThunk(fetchAllClassesData(instructor), store.dispatch, store.getState);

      expect(store.getState().common.allClasses.data)
        .toEqual([]);

      expect(store.getState().common.allClasses.status)
        .toEqual('error');
    });
  });

  describe('Courses', () => {
    test('Should successful fetch courses data', async () => {
      const coursesApiUrl = `${process.env.COURSE_OPERATIONS_API_V2_BASE_URL}/courses/`;
      const mockResponse = [
        {
          masterCourseId: 'course-v1:demo+demo1+2020',
          masterCourseName: 'Demo Course 1',
          numberOfClasses: 3,
          missingClassesForInstructor: 1,
          numberOfStudents: 1,
          numberOfPendingStudents: 5,
        },
      ];

      const instructorUserName = 'instructor01';

      axiosMock.onGet(coursesApiUrl)
        .reply(200, mockResponse);

      expect(store.getState().common.allCourses.status)
        .toEqual('initial');

      await executeThunk(fetchAllCourses(instructorUserName), store.dispatch, store.getState);

      expect(store.getState().common.allCourses.data)
        .toEqual(mockResponse);

      expect(store.getState().common.allCourses.status)
        .toEqual('success');
    });

    test('Should fail fetch courses data', async () => {
      const coursesApiUrl = `${process.env.COURSE_OPERATIONS_API_V2_BASE_URL}/courses/`;
      const instructorUserName = 'instructor01';

      axiosMock.onGet(coursesApiUrl)
        .reply(500);

      expect(store.getState().common.allCourses.status)
        .toEqual('initial');

      await executeThunk(fetchAllCourses(instructorUserName), store.dispatch, store.getState);

      expect(store.getState().common.allCourses.data)
        .toEqual([]);
    });
  });

  describe('Sessions', () => {
    const sessionsApiUrl = `${process.env.COURSE_OPERATIONS_API_V2_BASE_URL}/offering-runs/`;

    test('Should fetch the sessions of the institution sorted by name', async () => {
      axiosMock.onGet(sessionsApiUrl).reply(200, [
        { id: 2, name: 'Spring 2026 Session', offering_name: 'Offering' },
        { id: 1, name: 'Fall 2025 Session', offering_name: 'Offering' },
      ]);

      await executeThunk(fetchAllSessions(1), store.dispatch, store.getState);

      expect(axiosMock.history.get[0].params).toEqual({ institution_id: 1, limit: false });
      expect(store.getState().common.allSessions.data).toEqual([
        { id: 1, name: 'Fall 2025 Session', offeringName: 'Offering' },
        { id: 2, name: 'Spring 2026 Session', offeringName: 'Offering' },
      ]);
      expect(store.getState().common.allSessions.status).toEqual('success');
    });

    test('Should support a paginated sessions response', async () => {
      axiosMock.onGet(sessionsApiUrl).reply(200, { results: [{ id: 1, name: 'Fall 2025 Session' }] });

      await executeThunk(fetchAllSessions(1), store.dispatch, store.getState);

      expect(store.getState().common.allSessions.data).toEqual([{ id: 1, name: 'Fall 2025 Session' }]);
    });

    test('Should fail fetch sessions data', async () => {
      axiosMock.onGet(sessionsApiUrl).reply(500);

      await executeThunk(fetchAllSessions(1), store.dispatch, store.getState);

      expect(store.getState().common.allSessions.data).toEqual([]);
      expect(store.getState().common.allSessions.status).toEqual('error');
    });
  });
});
