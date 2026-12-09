import React from 'react';
import { renderWithProviders } from 'test-utils';
import { fireEvent, act, waitFor } from '@testing-library/react';

import ClassesFilters from 'features/Classes/ClassesFilters';
import { getClassesByInstructor, getOfferingRuns } from 'features/Common/data/api';
import { useProgramsAccess } from 'hooks';

jest.mock('@edx/frontend-platform/logging', () => ({
  logError: jest.fn(),
}));

jest.mock('hooks', () => ({
  ...jest.requireActual('hooks'),
  useProgramsAccess: jest.fn(),
}));

jest.mock('features/Common/data/api', () => ({
  getClassesByInstructor: jest.fn(() => Promise.resolve({ data: { results: [], count: 0 } })),
  getCoursesByInstructor: jest.fn(() => Promise.resolve({ data: [] })),
  getOfferingRuns: jest.fn(() => Promise.resolve({
    data: [
      { id: 2, name: 'Spring 2026 Session' },
      { id: 1, name: 'Fall 2025 Session' },
    ],
  })),
  getOfferingRunDetail: jest.fn(),
}));

jest.mock('react-select', () => function reactSelect({
  options, value, onChange, name,
}) {
  function handleChange(event) {
    const currentOption = options.find(
      (option) => String(option.value) === event.currentTarget.value,
    );
    onChange(currentOption || null);
  }

  return (
    <select data-testid={`select-${name}`} value={value?.value || ''} onChange={handleChange}>
      <option value="" label="label" />
      {options.map(({ label, value: optionValue }) => (
        <option key={optionValue} value={optionValue}>
          {label}
        </option>
      ))}
    </select>
  );
});

describe('Classes filters - Sessions', () => {
  const mockStore = {
    main: {
      username: 'testUser',
      institution: { id: 1, hasOfferings: true },
    },
    classes: {
      filters: {},
      table: { status: 'success', data: [], currentPage: 1 },
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('Should not request sessions nor render the Session filter when the feature is disabled', async () => {
    useProgramsAccess.mockReturnValue(false);

    const { queryByTestId } = renderWithProviders(
      <ClassesFilters />,
      { preloadedState: mockStore },
    );

    await waitFor(() => expect(getClassesByInstructor).toHaveBeenCalled());
    expect(getOfferingRuns).not.toHaveBeenCalled();
    expect(queryByTestId('select-offering_run_id')).not.toBeInTheDocument();
  });

  test('Should load the sessions of the institution and filter classes by the selected one', async () => {
    useProgramsAccess.mockReturnValue(true);

    const { getByTestId, findByText, getByText } = renderWithProviders(
      <ClassesFilters />,
      { preloadedState: mockStore },
    );

    expect(getOfferingRuns).toHaveBeenCalledWith(1, {});
    expect(await findByText('Fall 2025 Session')).toBeInTheDocument();
    expect(getByText('Spring 2026 Session')).toBeInTheDocument();

    getClassesByInstructor.mockClear();

    fireEvent.change(getByTestId('select-offering_run_id'), { target: { value: '1' } });
    await act(async () => {
      fireEvent.click(getByText('Apply'));
    });

    expect(getClassesByInstructor).toHaveBeenCalledWith(
      'testUser',
      expect.objectContaining({ offering_run_id: 1, institution_id: 1 }),
    );

    getClassesByInstructor.mockClear();

    await act(async () => {
      fireEvent.click(getByText('Reset'));
    });

    expect(getClassesByInstructor).toHaveBeenCalledWith(
      'testUser',
      expect.not.objectContaining({ offering_run_id: expect.anything() }),
    );
    expect(getByTestId('select-offering_run_id')).toHaveValue('');
  });
});
