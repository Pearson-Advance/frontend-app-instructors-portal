import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { Col, Form } from '@openedx/paragon';
import { Select, Button } from 'react-paragon-topaz';

import { fetchAllCourses, fetchAllClassesData, fetchAllSessions } from 'features/Common/data';
import { updateCurrentPage, updateFilters } from 'features/Classes/data/slice';
import { getClasses } from 'features/Classes/data';

import { RequestStatus, initialPage } from 'features/constants';
import { isInvalidUserOrInstitution } from 'helpers';
import { useProgramsAccess } from 'hooks';

const ClassesFilters = () => {
  const dispatch = useDispatch();
  const instructorUserName = useSelector((state) => state.main.username);
  const institution = useSelector((state) => state.main.institution);
  const filters = useSelector((state) => state.classes.filters);
  const courses = useSelector((state) => state.common.allCourses);
  const classes = useSelector((state) => state.common.allClasses);
  const sessions = useSelector((state) => state.common.allSessions) || { data: [], status: RequestStatus.INITIAL };

  const showSessionFilter = useProgramsAccess();
  const sessionsOptions = showSessionFilter
    ? sessions.data.map((session) => ({ label: session.name, value: session.id }))
    : [];

  const coursesOptions = courses.data
    .map((course) => ({ label: course.masterCourseName, value: course.masterCourseName }));
  const classesOptions = classes.data
    .map((classItem) => ({ label: classItem.className, value: classItem.classId }));

  const isCoursesLoading = courses.status === RequestStatus.LOADING;
  const isClassesLoading = classes.status === RequestStatus.LOADING;
  const isSessionsLoading = sessions.status === RequestStatus.LOADING;

  const [courseSelected, setCourseSelected] = useState(
    coursesOptions?.find((courseElement) => courseElement.value === filters?.course_name)
    || null,
  );
  const [classSelected, setClassSelected] = useState(
    classesOptions?.find((classElement) => classElement.value === filters?.class_id)
    || null,
  );
  const [sessionSelected, setSessionSelected] = useState(
    sessionsOptions?.find((sessionElement) => sessionElement.value === filters?.offering_run_id)
    || null,
  );
  const [classFilter, setClassFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const isValidClassFilter = classFilter.trim().length > 1;
  const isButtonDisabled = courseSelected === null
  && classSelected === null
  && sessionSelected === null
  && !isValidClassFilter
  && !startDate
  && !endDate;

  const initialRequestParams = {
    limit: true,
    page: initialPage,
    institution_id: institution?.id,
  };

  const handleSelectFilters = async (e) => {
    e.preventDefault();

    if (isButtonDisabled) { return; }

    const filtersParams = {
      class_id: classSelected?.value,
      course_name: courseSelected?.value,
      offering_run_id: sessionSelected?.value,
      institution_id: institution?.id,
      class_name: classFilter || '',
      start_date: startDate || null,
      end_date: endDate || null,
    };

    dispatch(updateFilters(filtersParams));
    dispatch(updateCurrentPage(initialPage));
    dispatch(getClasses(instructorUserName, { ...filtersParams, ...initialRequestParams }));
  };

  const handleCleanFilters = () => {
    dispatch(getClasses(instructorUserName, { institution_id: institution?.id, ...initialRequestParams }));
    setClassSelected(null);
    setCourseSelected(null);
    setSessionSelected(null);
    setClassFilter('');
    setStartDate('');
    setEndDate('');
    dispatch(updateFilters({}));
  };

  useEffect(() => {
    if (isInvalidUserOrInstitution(instructorUserName, institution)) { return; }

    dispatch(fetchAllCourses(instructorUserName, { institution_id: institution?.id }));
    dispatch(fetchAllClassesData(instructorUserName, { institution_id: institution?.id }));
  }, [dispatch, instructorUserName, institution]);

  useEffect(() => {
    if (!showSessionFilter || isInvalidUserOrInstitution(instructorUserName, institution)) { return; }

    dispatch(fetchAllSessions(institution?.id));
  }, [dispatch, instructorUserName, institution, showSessionFilter]);

  return (
    <Form onSubmit={handleSelectFilters} className="w-100 px-4 d-flex flex-column align-items-center">
      <Form.Row className="px-0 d-flex flex-wrap w-100 mr-0">
        <Form.Group as={Col} className="mr-0 w-100 px-0">
          <Form.Control
            className="w-100 mr-0"
            type="text"
            floatingLabel="Class name"
            name="class_name"
            data-testid="class_name"
            onChange={(e) => setClassFilter(e.target.value)}
            value={classFilter}
          />
        </Form.Group>
      </Form.Row>
      <Form.Row className="d-flex flex-wrap w-100 mr-0">
        <Form.Group as={Col} className="w-50 px-0">
          <Form.Control
            type="date"
            floatingLabel="Class start date from"
            className="my-1 mr-2"
            name="start_date"
            data-testid="start_date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </Form.Group>
        <Form.Group as={Col} className="w-50 px-0">
          <Form.Control
            type="date"
            floatingLabel="Class start date to"
            className="my-1 mr-0"
            name="end_date"
            data-testid="end_date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </Form.Group>
      </Form.Row>
      <Form.Row className="px-0 d-flex flex-wrap w-100">
        <Form.Group as={Col} className="px-0 w-50">
          <Select
            placeholder="Course"
            name="course_name"
            className="mr-2 select"
            options={coursesOptions}
            onChange={option => setCourseSelected(option)}
            value={courseSelected}
            isLoading={isCoursesLoading}
            isDisabled={isCoursesLoading}
          />
        </Form.Group>
        <Form.Group as={Col} className="px-0 w-50">
          <Select
            placeholder="Class"
            name="class_id"
            options={classesOptions}
            onChange={option => setClassSelected(option)}
            value={classSelected}
            isLoading={isClassesLoading}
            isDisabled={isClassesLoading}
          />
        </Form.Group>
      </Form.Row>
      {showSessionFilter && (
        <Form.Row className="px-0 d-flex flex-wrap w-100 mr-0">
          <Form.Group as={Col} className="px-0 w-100">
            <Select
              placeholder="Session"
              name="offering_run_id"
              className="mr-0 select"
              options={sessionsOptions}
              onChange={option => setSessionSelected(option)}
              value={sessionSelected}
              isLoading={isSessionsLoading}
              isDisabled={isSessionsLoading}
              isClearable
            />
          </Form.Group>
        </Form.Row>
      )}
      <Form.Group className="w-100 d-flex justify-content-end px-0">
        <Button
          onClick={handleCleanFilters}
          variant="tertiary"
          text
          className="mr-2"
          disabled={isButtonDisabled}
        >
          Reset
        </Button>
        <Button type="submit" disabled={isButtonDisabled}>Apply</Button>
      </Form.Group>
    </Form>
  );
};

export default ClassesFilters;
