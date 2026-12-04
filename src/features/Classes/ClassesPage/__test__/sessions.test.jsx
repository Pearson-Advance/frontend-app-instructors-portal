import React from 'react';
import { screen, within } from '@testing-library/react';
import { Route } from 'react-router-dom';

import { renderWithProviders } from 'test-utils';

import ClassesPage from 'features/Classes/ClassesPage';
import { useProgramsAccess } from 'hooks';

jest.mock('@edx/frontend-platform/logging', () => ({
  logError: jest.fn(),
}));

jest.mock('hooks', () => ({
  ...jest.requireActual('hooks'),
  useProgramsAccess: jest.fn(),
}));

describe('Classes page - Session column', () => {
  const mockStore = {
    classes: {
      table: {
        data: [
          {
            classId: 'ccx-v1:demo+demo1+2020+ccx@1',
            className: 'Class in a session',
            masterCourseName: 'Demo Course 1',
            instructors: [],
            offeringRunId: 7,
          },
          {
            classId: 'ccx-v1:demo+demo1+2020+ccx@2',
            className: 'Class without session',
            masterCourseName: 'Demo Course 1',
            instructors: [],
            offeringRunId: null,
          },
        ],
        count: 2,
        num_pages: 1,
        current_page: 1,
      },
    },
    common: {
      allClasses: { data: [], status: 'success' },
      allCourses: { data: [], status: 'success' },
      allSessions: { data: [{ id: 7, name: 'Fall 2025 Session' }], status: 'success' },
    },
  };

  const renderPage = () => renderWithProviders(
    <Route path="/classes" element={<ClassesPage />} />,
    { preloadedState: mockStore, initialEntries: ['/classes'] },
  );

  test('Should show the real session name of each class or a fallback', () => {
    useProgramsAccess.mockReturnValue(true);
    renderPage();

    const headers = screen.getAllByRole('columnheader');
    const sessionIndex = headers.findIndex((header) => header.textContent.includes('Session'));
    const getSessionCell = (className) => {
      const row = screen.getByText(className).closest('tr');
      return within(row).getAllByRole('cell')[sessionIndex];
    };

    expect(sessionIndex).toBeGreaterThan(-1);
    expect(getSessionCell('Class in a session')).toHaveTextContent('Fall 2025 Session');
    expect(getSessionCell('Class without session')).toHaveTextContent(/^-$/);
  });

  test('Should not render the Session column when the feature is disabled', () => {
    useProgramsAccess.mockReturnValue(false);
    renderPage();

    expect(screen.queryByRole('columnheader', { name: /Session/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Session')).not.toBeInTheDocument();
    expect(screen.queryByText('Fall 2025 Session')).not.toBeInTheDocument();
  });
});
