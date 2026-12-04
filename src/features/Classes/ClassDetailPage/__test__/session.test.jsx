import React from 'react';
import { Route } from 'react-router-dom';

import { renderWithProviders } from 'test-utils';

import ClassDetailPage from 'features/Classes/ClassDetailPage';
import { getOfferingRunDetail } from 'features/Common/data/api';
import { useProgramsAccess } from 'hooks';
import { RequestStatus } from 'features/constants';

jest.mock('features/Classes/ClassDetailPage/InstructorCard', () => function InstructorCard() {
  return <div data-testid="instructor-card" />;
});

jest.mock('features/Classes/EnrollStudent', () => function EnrollStudent() {
  return <div data-testid="enroll-student" />;
});

jest.mock('features/Main/ActionsDropdown', () => jest.fn(() => <div data-testid="actions-dropdown" />));

jest.mock('features/Common/data', () => ({
  ...jest.requireActual('features/Common/data'),
  fetchAllClassesData: jest.fn(() => () => {}),
}));

jest.mock('features/Students/data', () => ({
  ...jest.requireActual('features/Students/data'),
  fetchStudentsData: jest.fn(() => () => {}),
}));

jest.mock('features/Common/data/api', () => ({
  ...jest.requireActual('features/Common/data/api'),
  getOfferingRunDetail: jest.fn(),
}));

jest.mock('hooks', () => ({
  ...jest.requireActual('hooks'),
  useProgramsAccess: jest.fn(),
}));

jest.mock('@edx/frontend-platform/logging', () => ({
  logError: jest.fn(),
}));

jest.mock('@edx/frontend-platform', () => ({
  getConfig: jest.fn(() => ({
    LEARNING_MICROFRONTEND_URL: 'http://localhost:2000',
    GRADEBOOK_MICROFRONTEND_URL: '',
    LMS_BASE_URL: '',
  })),
}));

const classId = 'ccx-v1:demo+demo1+2020+ccx@40';

const buildStore = (classInfo) => ({
  main: {
    username: 'instructor123',
    institution: { id: 1, hasOfferings: true },
  },
  common: {
    allClasses: {
      status: RequestStatus.SUCCESS,
      data: [{ className: 'Demo Class', classId, ...classInfo }],
    },
  },
  students: {
    table: {
      status: RequestStatus.SUCCESS, data: [], count: 0, numPages: 1,
    },
  },
  instructor: {
    info: { hasEnrollmentPrivilege: true },
  },
});

const renderPage = (classInfo = {}) => renderWithProviders(
  <Route path="/classes/:classId" element={<ClassDetailPage />} />,
  {
    preloadedState: buildStore(classInfo),
    initialEntries: [`/classes/${classId}`],
  },
);

describe('ClassDetailPage - Session', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getOfferingRunDetail.mockResolvedValue({ data: { id: 7, name: 'Fall 2025 Session' } });
  });

  test('shows the real session name returned by the API', async () => {
    useProgramsAccess.mockReturnValue(true);

    const { findByText } = renderPage({ offeringRunId: 7 });

    expect(await findByText('Session: Fall 2025 Session')).toBeInTheDocument();
    expect(getOfferingRunDetail).toHaveBeenCalledWith(1, 7);
  });

  test('does not request a session when the class has none', () => {
    useProgramsAccess.mockReturnValue(true);

    const { queryByText } = renderPage({ offeringRunId: null });

    expect(getOfferingRunDetail).not.toHaveBeenCalled();
    expect(queryByText(/Session:/)).not.toBeInTheDocument();
  });

  test('does not request a session when the feature is disabled', () => {
    useProgramsAccess.mockReturnValue(false);

    const { queryByText } = renderPage({ offeringRunId: 7 });

    expect(getOfferingRunDetail).not.toHaveBeenCalled();
    expect(queryByText(/Session:/)).not.toBeInTheDocument();
  });

  test('hides the enroll button when the class belongs to a session', async () => {
    useProgramsAccess.mockReturnValue(true);

    const { findByText, queryByText } = renderPage({ offeringRunId: 7 });

    await findByText('Session: Fall 2025 Session');
    expect(queryByText('Invite student to enroll')).not.toBeInTheDocument();
  });

  test('shows the enroll button when the class has no session', () => {
    useProgramsAccess.mockReturnValue(true);

    const { getByText } = renderPage({ offeringRunId: null });

    expect(getByText('Invite student to enroll')).toBeInTheDocument();
  });
});
