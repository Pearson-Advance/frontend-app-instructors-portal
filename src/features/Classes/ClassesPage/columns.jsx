/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatUTCDate } from 'react-paragon-topaz';
import { useSelector, useDispatch } from 'react-redux';
import { getConfig } from '@edx/frontend-platform';
import { logError } from '@edx/frontend-platform/logging';
import { Toast } from '@openedx/paragon';

import { useInstitutionIdQueryParam, useToast } from 'hooks';
import { downloadFileFromBlob } from 'helpers';

import { fetchLabSummaryLink } from 'features/Classes/data/thunks';
import { fetchGradebookCsv } from 'features/Classes/data/api';
import EnrollStudent from 'features/Classes/EnrollStudent';
import ActionsDropdown from 'features/Main/ActionsDropdown';

const columns = [
  {
    Header: '',
    accessor: 'courseName',
    cellClassName: 'dropdownColumn',
    disableSortBy: true,
    Cell: ({ row }) => {
      const {
        className,
        classId,
        labSummaryTag,
        offeringRunId,
      } = row.original;

      const dispatch = useDispatch();
      const gradebookUrl = getConfig().GRADEBOOK_MICROFRONTEND_URL || getConfig().LMS_BASE_URL;
      const { hasEnrollmentPrivilege = false } = useSelector((state) => state.instructor.info);
      const {
        isVisible,
        message,
        showToast,
        hideToast,
      } = useToast();

      const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
      const [isDownloadingGradebook, setIsDownloadingGradebook] = useState(false);

      const decodedClassId = decodeURIComponent(classId);

      const handleGradebookButton = () => {
        window.open(`${gradebookUrl}/gradebook/${decodedClassId}`, '_blank', 'noopener,noreferrer');
      };

      const handleScheduleButton = () => {
        window.open(`${getConfig().LMS_BASE_URL}/courses/${decodedClassId}/ccx_coach`, '_blank', 'noopener,noreferrer');
      };

      const handleDownloadGradebook = async () => {
        if (isDownloadingGradebook) { return; }

        setIsDownloadingGradebook(true);
        showToast('Downloading gradebook. This may take a moment, please wait...');

        try {
          const response = await fetchGradebookCsv(decodedClassId);
          downloadFileFromBlob(response.data, `${decodedClassId}-ccx-grades.csv`);
          hideToast();
        } catch (error) {
          showToast('An error occurred while downloading the gradebook. Please try again.');
          logError(error);
        } finally {
          setIsDownloadingGradebook(false);
        }
      };

      const handleLabSummary = () => {
        dispatch(fetchLabSummaryLink(classId, labSummaryTag, (dashboardMessage) => {
          showToast(dashboardMessage);
        }));
      };

      const handleEnrollStudentModal = () => setIsEnrollModalOpen(!isEnrollModalOpen);

      const handleViewClassContent = () => {
        window.open(
          `${getConfig().LEARNING_MICROFRONTEND_URL}/course/${classId}/home`,
          '_blank',
          'noopener,noreferrer',
        );
      };

      const extraOptions = [
        {
          handleClick: handleViewClassContent,
          iconSrc: <i className="fa-regular fa-eye mr-3" />,
          label: 'View class content',
          visible: true,
        },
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
          visible: !!labSummaryTag,
        },
        {
          handleClick: handleEnrollStudentModal,
          iconSrc: <i className="fa-solid fa-user-plus mr-2" />,
          label: 'Enroll student',
          // Students of a session class are enrolled through the session, not the class.
          visible: hasEnrollmentPrivilege && !offeringRunId,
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
          <EnrollStudent
            isOpen={isEnrollModalOpen}
            onClose={handleEnrollStudentModal}
            className={className}
            customClassId={classId}
          />
          <ActionsDropdown options={extraOptions} vertIcon={false} />
        </>
      );
    },
  },
  {
    Header: 'Class',
    accessor: 'className',
    Cell: ({ row }) => {
      const addQueryParam = useInstitutionIdQueryParam();
      const url = addQueryParam(`/classes/${row.original.classId}?previous=classes`);

      return (
        <Link
          to={url}
          className="link"
        >
          {row.values.className}
        </Link>
      );
    },
  },
  {
    Header: 'Course',
    accessor: 'masterCourseName',
  },
  {
    Header: 'Institution',
    accessor: 'institutionName',
  },
  {
    Header: 'Start date',
    accessor: 'startDate',
    Cell: ({ row }) => {
      const startDate = row.original.startDate ? formatUTCDate(row.original.startDate, 'MM/dd/yy') : '-';
      return <span>{startDate}</span>;
    },
  },
  {
    Header: 'End date',
    accessor: 'endDate',
    Cell: ({ row }) => {
      const endDate = row.original.endDate ? formatUTCDate(row.original.endDate, 'MM/dd/yy') : '-';
      return <span>{endDate}</span>;
    },
  },
  {
    Header: 'Min',
    accessor: 'minStudentsAllowed',
  },
  {
    Header: 'Max',
    accessor: 'maxStudents',
  },
  {
    Header: 'Students enrolled',
    accessor: 'numberOfStudents',
  },
];

const sessionColumn = {
  Header: 'Session',
  accessor: 'sessionName',
  Cell: ({ row }) => <span>{row.values.sessionName || '-'}</span>,
};

/**
 * Builds the class list columns, optionally including the Session column.
 * @param {boolean} [showSession=false] - Whether to include the Session column.
 */
const getColumns = (showSession = false) => {
  if (!showSession) {
    return columns;
  }

  const result = [...columns];
  const courseIndex = result.findIndex((column) => column.accessor === 'masterCourseName');
  result.splice(courseIndex + 1, 0, sessionColumn);

  return result;
};

export { columns, getColumns };
