import React, { useMemo, useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getConfig } from '@edx/frontend-platform';
import { logError } from '@edx/frontend-platform/logging';

import Table from 'features/Main/Table';
import { Button } from 'react-paragon-topaz';
import {
  Container,
  Pagination,
  Toast,
} from '@openedx/paragon';

import { useInstitutionIdQueryParam, useToast, useProgramsAccess } from 'hooks';
import { fetchLabSummaryLink } from 'features/Classes/data/thunks';
import { fetchGradebookCsv } from 'features/Classes/data/api';
import InstructorCard from 'features/Classes/ClassDetailPage/InstructorCard';
import EnrollStudent from 'features/Classes/EnrollStudent';

import { fetchStudentsData } from 'features/Students/data';
import { resetStudentsTable, updateCurrentPage } from 'features/Students/data/slice';
import { updateActiveTab } from 'features/Main/data/slice';
import { fetchAllClassesData } from 'features/Common/data';
import { getOfferingRunDetail } from 'features/Common/data/api';

import ActionsDropdown from 'features/Main/ActionsDropdown';
import { getColumns } from 'features/Classes/ClassDetailPage/columns';
import { RequestStatus, initialPage } from 'features/constants';
import { isInvalidUserOrInstitution, downloadFileFromBlob } from 'helpers';

import 'features/Classes/ClassDetailPage/index.scss';

const ClassDetailPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { classId } = useParams();
  const queryParams = new URLSearchParams(location.search);
  const previousPage = queryParams.get('previous') || 'classes';
  const students = useSelector((state) => state.students.table);
  const username = useSelector((state) => state.main.username);
  const institution = useSelector((state) => state.main.institution);
  const [classInfo] = useSelector((state) => state.common.allClasses?.data);
  const showSession = useProgramsAccess();
  const {
    isVisible,
    message,
    showToast,
    hideToast,
  } = useToast();

  // Set to 'true' by default to maintain normal behavior.
  const enableEnrollmentPrivilege = getConfig()?.SHOW_INSTRUCTOR_FEATURES || true;
  const { hasEnrollmentPrivilege = enableEnrollmentPrivilege } = useSelector((state) => state.instructor.info);

  const enableDeleteEnrollment = getConfig()?.SHOW_INSTRUCTOR_FEATURES ? hasEnrollmentPrivilege : false;
  const offeringRunId = classInfo?.offeringRunId;
  const isSessionClass = Boolean(offeringRunId);
  const COLUMNS = useMemo(() => getColumns({
    hasEnrollmentPrivilege: enableDeleteEnrollment,
    isSessionClass,
  }), [enableDeleteEnrollment, isSessionClass]);

  const [currentPage, setCurrentPage] = useState(initialPage);
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [isDownloadingGradebook, setIsDownloadingGradebook] = useState(false);
  const [sessionName, setSessionName] = useState('');

  const isLoading = students.status === RequestStatus.LOADING;
  const className = (classInfo?.className || '');

  const classLink = `${getConfig().LEARNING_MICROFRONTEND_URL}/course/${classId}/home`;
  const gradebookUrl = getConfig().GRADEBOOK_MICROFRONTEND_URL || getConfig().LMS_BASE_URL;
  const addQueryParam = useInstitutionIdQueryParam();

  useEffect(() => {
    if (isInvalidUserOrInstitution(username, institution)) { return () => {}; }

    const params = {
      page: currentPage,
      class_name: className,
      institution_id: institution?.id,
      limit: true,
    };
    // Leaves a gap time space to prevent being override by ActiveTabUpdater component
    setTimeout(() => dispatch(updateActiveTab(previousPage)), 100);
    dispatch(fetchStudentsData(username, params));

    return () => {
      dispatch(resetStudentsTable());
    };
  }, [username, dispatch, currentPage, className, previousPage, institution]);

  useEffect(() => {
    if (isInvalidUserOrInstitution(username, institution)) { return; }

    const params = {
      class_id: classId,
      limit: false,
      institution_id: institution?.id,
    };
    dispatch(fetchAllClassesData(username, params));
  }, [username, classId, dispatch, institution]);

  useEffect(() => {
    setSessionName('');

    if (!showSession || !offeringRunId || !institution?.id) { return () => {}; }

    let isActive = true;

    getOfferingRunDetail(institution.id, offeringRunId)
      .then(({ data }) => { if (isActive) { setSessionName(data?.name || ''); } })
      .catch(logError);

    return () => { isActive = false; };
  }, [showSession, offeringRunId, institution?.id]);

  const handlePagination = (targetPage) => {
    setCurrentPage(targetPage);
    dispatch(updateCurrentPage(targetPage));
  };

  const handleBackButton = () => (previousPage ? navigate(addQueryParam(`/${previousPage}`)) : navigate(addQueryParam('/classes')));

  const handleEnrollStudentModal = () => setIsEnrollModalOpen(!isEnrollModalOpen);

  const handleGradebookButton = () => {
    window.open(`${gradebookUrl}/gradebook/${classId}`, '_blank', 'noopener,noreferrer');
  };

  const handleScheduleButton = () => {
    window.open(`${getConfig().LMS_BASE_URL}/courses/${classId}/ccx_coach`, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadGradebook = async () => {
    if (isDownloadingGradebook) { return; }

    setIsDownloadingGradebook(true);
    showToast('Downloading gradebook. This may take a moment, please wait...');

    try {
      const response = await fetchGradebookCsv(classId);
      downloadFileFromBlob(response.data, `${classId}-ccx-grades.csv`);
      hideToast();
    } catch (error) {
      showToast('An error occurred while downloading the gradebook. Please try again.');
      logError(error);
    } finally {
      setIsDownloadingGradebook(false);
    }
  };

  const handleLabSummary = () => {
    dispatch(fetchLabSummaryLink(classId, classInfo?.labSummaryTag, (dashboardMessage) => {
      showToast(dashboardMessage);
    }));
  };

  const extraOptions = [
    {
      handleClick: handleGradebookButton,
      iconSrc: <i className="fa-regular fa-book mr-3" />,
      label: 'Gradebook',
      visible: true,
    },
    {
      handleClick: handleDownloadGradebook,
      iconSrc: <i className="fa-solid fa-download mr-3" />,
      label: 'Download Gradebook',
      visible: true,
      disabled: isDownloadingGradebook,
    },
    {
      handleClick: handleScheduleButton,
      iconSrc: <i className="fa-regular fa-calendar mr-3" />,
      label: 'Schedule',
      visible: true,
    },
    {
      handleClick: handleLabSummary,
      iconSrc: <i className="fa-regular fa-rectangle-list mr-3" />,
      label: 'Lab Dashboard',
      visible: !!classInfo?.labSummaryTag,
    },
  ];

  return (
    <>
      <Toast
        onClose={hideToast}
        show={isVisible}
        className="toast-message"
        data-testid="toast-message"
      >
        {message}
      </Toast>
      {!classInfo && (
        <Container className="px-5 mt-3 page-content-container d-flex justify-content-center">
          <p>You must be an instructor in this class to see the information.</p>
        </Container>
      )}
      {classInfo && (
        <Container className="px-5 mt-3">
          <div className="d-flex justify-content-between my-4 flex-column flex-sm-row">
            <div className="d-flex align-items-center mb-2">
              <Button onClick={handleBackButton} className="mr-3 link back-arrow" variant="tertiary">
                <i className="fa-solid fa-arrow-left" />
              </Button>
              <div>
                <h3 className="h2 mb-0 course-title">Class details: {className}</h3>
                {showSession && sessionName && (
                  <span className="text-muted small">Session: {sessionName}</span>
                )}
              </div>
            </div>
            <Button
              as="a"
              href={classLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-decoration-none text-white button-view-class"
            >
              <i className="fa-solid fa-arrow-up-right-from-square mr-2 mb-1" />
              View class
            </Button>
          </div>
          <InstructorCard />
          <div className="d-flex justify-content-end my-3 align-items-center ">
            {
              // Students of a session class are enrolled through the session, not the class.
              hasEnrollmentPrivilege && !offeringRunId && (
                <Button
                  onClick={handleEnrollStudentModal}
                  className="text-decoration-none text-primary bg-white"
                >
                  Invite student to enroll
                </Button>
              )
            }
            <ActionsDropdown options={extraOptions} />
          </div>
          <Table
            isLoading={isLoading}
            columns={COLUMNS}
            count={students.count}
            data={students.data}
            emptyText="No students found."
            rowClassName="my-4"
          />

          {students.numPages > 1 && (
            <Pagination
              paginationLabel="paginationNavigation"
              pageCount={students.numPages}
              currentPage={currentPage}
              onPageSelect={handlePagination}
              variant="reduced"
              className="mx-auto pagination-table"
              size="small"
            />
          )}
          <EnrollStudent
            isOpen={isEnrollModalOpen}
            onClose={handleEnrollStudentModal}
            className={className}
          />
        </Container>
      )}
    </>
  );
};

export default ClassDetailPage;
