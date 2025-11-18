import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Typography,
  Button,
  Link,
  Flex,
  Card,
  CardHeader,
  CardBody,
  CardBadge,
  EmptyStateLayout,
  Loader,
  Tag,
  Divider,
  TextInput,
  SingleSelect,
  SingleSelectOption,
  Grid,
} from '@strapi/design-system';
import { Layouts, useAuth } from '@strapi/strapi/admin';
import { Download, ArrowLeft } from '@strapi/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetchClient } from '@strapi/strapi/admin';
import { useNotification } from '@strapi/strapi/admin';
import { useIntl } from 'react-intl';

const FormSubmissions = () => {
  const { formId } = useParams();
  const push = useNavigate();
  const { get } = useFetchClient();
  const { toggleNotification } = useNotification();
  const { formatMessage } = useIntl();
  const [submissions, setSubmissions] = useState([]);
  const [formName, setFormName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState(null);
  const [exportingFormat, setExportingFormat] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('all');
  const token = useAuth('plugin::form-builder.form', (value) => value.token);

  const contentLayoutStyles = {
    maxWidth: '1120px',
    margin: '0 auto',
    display: 'grid',
    gap: '24px',
  };

  const cardProps = {
    background: 'neutral0',
    padding: 5,
    shadow: 'tableShadow',
    hasRadius: true,
    borderColor: 'neutral150',
    borderWidth: '1px',
    borderStyle: 'solid',
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchTerm(searchInput.trim());
    }, 300);

    return () => clearTimeout(handler);
  }, [searchInput]);

  const fetchForm = useCallback(async () => {
    try {
      const { data } = await get(`/form-builder/forms/${formId}`);
      setForm(data);
    } catch (err) {
      console.error(err);
      toggleNotification({
        type: 'warning',
        message: formatMessage({ id: 'form-builder.notifications.submissions.formError', defaultMessage: 'Failed to fetch form details.' }),
      });
    }
  }, [formId, get, toggleNotification, formatMessage]);

  const fetchSubmissions = useCallback(async (withLoader = false) => {
    if (withLoader) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const { data } = await get(`/form-builder/forms/${formId}/submissions`);
      setSubmissions(data.submissions);
      setFormName(data.formName);
    } catch (err) {
      console.error(err);
      toggleNotification({
        type: 'warning',
        message: formatMessage({ id: 'form-builder.notifications.submissions.loadError', defaultMessage: 'Failed to fetch submissions.' }),
      });
    } finally {
      if (withLoader) {
        setIsLoading(false);
      } else {
        setIsRefreshing(false);
      }
    }
  }, [formId, get, toggleNotification, formatMessage]);

  const handleClearFilters = useCallback(() => {
    setSearchInput('');
    setDateFilter('all');
  }, []);

  useEffect(() => {
    fetchSubmissions(true);
    fetchForm();
  }, [fetchSubmissions, fetchForm]);

  const filteredSubmissions = useMemo(() => {
    if (!submissions.length) {
      return [];
    }

    const normalizedTerm = searchTerm.toLowerCase();

    if (!normalizedTerm && dateFilter === 'all') {
      return submissions;
    }

    return submissions.filter((submission) => {
      const createdAt = submission.createdAt ? new Date(submission.createdAt) : null;
      let matchesTerm = true;
      let matchesDate = true;

      if (dateFilter !== 'all') {
        if (!createdAt || Number.isNaN(createdAt.getTime())) {
          matchesDate = false;
        } else {
          const now = new Date();
          const diffMs = now.getTime() - createdAt.getTime();

          if (dateFilter === '24h') {
            matchesDate = diffMs <= 24 * 60 * 60 * 1000;
          } else if (dateFilter === '7d') {
            matchesDate = diffMs <= 7 * 24 * 60 * 60 * 1000;
          } else if (dateFilter === '30d') {
            matchesDate = diffMs <= 30 * 24 * 60 * 60 * 1000;
          }
        }
      }

      if (normalizedTerm) {
        const createdAtString = createdAt && !Number.isNaN(createdAt.getTime()) ? createdAt.toLocaleString().toLowerCase() : '';
        const idMatch = String(submission.id).toLowerCase().includes(normalizedTerm);
        const fieldValues = form?.fields?.map((field) => submission.data?.[field.id]) ?? Object.values(submission.data || {});
        const fieldMatch = fieldValues.some((value) => {
          if (value === null || value === undefined) {
            return false;
          }

          if (typeof value === 'object') {
            try {
              return JSON.stringify(value).toLowerCase().includes(normalizedTerm);
            } catch (error) {
              console.error('Failed to stringify submission value', error);
              return false;
            }
          }

          return String(value).toLowerCase().includes(normalizedTerm);
        });

        matchesTerm = createdAtString.includes(normalizedTerm) || idMatch || fieldMatch;
      }

      return matchesTerm && matchesDate;
    });
  }, [submissions, searchTerm, dateFilter, form]);

  const hasFilters = searchInput.trim().length > 0 || dateFilter !== 'all';

  const handleExport = useCallback(async (format) => {
    if (!token) {
      toggleNotification({
        type: 'warning',
        message: formatMessage({ id: 'form-builder.token.missing', defaultMessage: 'Missing authentication token. Please reload the admin panel.' }),
      });
      return;
    }

    try {
      setExportingFormat(format);
      const response = await fetch(`/form-builder/forms/${formId}/export?format=${format}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        toggleNotification({
          type: 'danger',
          message: formatMessage({ id: 'form-builder.notifications.submissions.exportError', defaultMessage: 'Failed to export submissions.' }),
        });
        return;
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const extension = format === 'pdf' ? 'pdf' : 'xlsx';
      link.href = url;
      link.setAttribute('download', `${formName || 'form'}-submissions.${extension}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toggleNotification({
        type: 'warning',
        message: formatMessage({ id: 'form-builder.notifications.submissions.exportError', defaultMessage: 'Failed to export submissions.' }),
      });
    } finally {
      setExportingFormat(null);
    }
  }, [token, toggleNotification, formatMessage, formId, formName]);

  const formatValue = (value, fieldType) => {
    if (value === null || value === undefined) return '-';

    switch (fieldType) {
      case 'boolean':
        return value ? 'Yes' : 'No';
      case 'date':
        return new Date(value).toLocaleDateString();
      case 'datetime':
        return new Date(value).toLocaleString();
      case 'time':
        return value;
      case 'json':
        return (
          <Box
            as="pre"
            padding={4}
            background="neutral100"
            hasRadius
            overflow="auto"
            maxHeight="18rem"
          >
            {JSON.stringify(value, null, 2)}
          </Box>
        );
      case 'upload':
        if (Array.isArray(value)) {
          return value.map((file, index) => (
            <Link key={index} href={file.url} isExternal>
              <Flex gap={2} alignItems="center">
                <Download /> {file.name}
              </Flex>
            </Link>
          ));
        }
        return (
          <Link href={value.url} isExternal>
            <Flex gap={2} alignItems="center">
              <Download /> {value.name}
            </Flex>
          </Link>
        );
      default:
        return <Typography>{String(value)}</Typography>;
    }
  };

  if (isLoading) {
    return (
      <Layouts.Root>
        <Layouts.Header
          title={formName || formatMessage({ id: 'form-builder.submissions.title', defaultMessage: 'Form submissions' })}
          subtitle={formatMessage({ id: 'form-builder.submissions.subtitle', defaultMessage: 'Track entries submitted through this form.' })}
        />
        <Layouts.Content>
          <Box background="neutral100" paddingTop={6} paddingBottom={10}>
            <Box style={contentLayoutStyles}>
              <Box {...cardProps}>
                <Loader>{formatMessage({ id: 'form-builder.submissions.loading', defaultMessage: 'Loading submissions...' })}</Loader>
              </Box>
            </Box>
          </Box>
        </Layouts.Content>
      </Layouts.Root>
    );
  }

  if (!submissions.length) {
    return (
      <Layouts.Root>
        <Layouts.Header
          title={formName}
          subtitle={formatMessage({ id: 'form-builder.submissions.subtitle', defaultMessage: 'Track entries submitted through this form.' })}
          primaryAction={
            <Button
              onClick={() => handleExport('xlsx')}
              startIcon={<Download />}
              disabled
            >
              {formatMessage({ id: 'form-builder.submissions.export.xlsx', defaultMessage: 'Export XLSX' })}
            </Button>
          }
        />
        <Layouts.Content>
          <Box background="neutral100" paddingTop={6} paddingBottom={10}>
            <Box style={contentLayoutStyles}>
              <Box {...cardProps}>
                <EmptyStateLayout
                  icon={<Download />}
                  content={formatMessage({ id: 'form-builder.submissions.empty', defaultMessage: 'No submissions yet. Share your form to start collecting responses.' })}
                />
              </Box>
            </Box>
          </Box>
        </Layouts.Content>
      </Layouts.Root>
    );
  }

  return (
    <Layouts.Root>
      <Layouts.Header
        title={formName}
        subtitle={formatMessage({ id: 'form-builder.submissions.subtitle', defaultMessage: 'Track entries submitted through this form.' })}
        primaryAction={
          <Flex gap={2} wrap="wrap">
            <Button
              variant="tertiary"
              startIcon={<ArrowLeft />}
              onClick={() => push('/plugins/form-builder')}
            >
              {formatMessage({ id: 'form-builder.actions.back', defaultMessage: 'Back to forms' })}
            </Button>
            <Button
              onClick={() => handleExport('xlsx')}
              startIcon={<Download />}
              loading={exportingFormat === 'xlsx'}
              disabled={!!exportingFormat || isRefreshing}
            >
              {formatMessage({ id: 'form-builder.submissions.export.xlsx', defaultMessage: 'Export XLSX' })}
            </Button>
            <Button
              variant="secondary"
              onClick={() => handleExport('pdf')}
              startIcon={<Download />}
              loading={exportingFormat === 'pdf'}
              disabled={!!exportingFormat || isRefreshing}
            >
              {formatMessage({ id: 'form-builder.submissions.export.pdf', defaultMessage: 'Export PDF' })}
            </Button>
            <Button
              variant="tertiary"
              loading={isRefreshing}
              disabled={isRefreshing || !!exportingFormat}
              onClick={() => fetchSubmissions()}
            >
              {formatMessage({ id: 'form-builder.submissions.refresh', defaultMessage: 'Refresh' })}
            </Button>
          </Flex>
        }
      />
      <Layouts.Content>
        <Box background="neutral100" paddingTop={6} paddingBottom={10}>
          <Box style={contentLayoutStyles}>
            <Box {...cardProps}>
              <Flex direction="column" gap={4} alignItems="stretch">
                <TextInput
                  label={formatMessage({ id: 'form-builder.submissions.search.label', defaultMessage: 'Search responses' })}
                  placeholder={formatMessage({ id: 'form-builder.submissions.search.placeholder', defaultMessage: 'Search by answer, ID or date' })}
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  type="search"
                />

                <Flex gap={2} alignItems="flex-end" wrap="wrap">
                  <Box style={{ minWidth: '12rem' }}>
                    <SingleSelect
                      label={formatMessage({ id: 'form-builder.submissions.filter.created.label', defaultMessage: 'Created' })}
                      value={dateFilter}
                      onChange={(value) => setDateFilter(value)}
                    >
                      <SingleSelectOption value="all">
                        {formatMessage({ id: 'form-builder.submissions.filter.created.all', defaultMessage: 'All time' })}
                      </SingleSelectOption>
                      <SingleSelectOption value="24h">
                        {formatMessage({ id: 'form-builder.submissions.filter.created.24h', defaultMessage: 'Last 24 hours' })}
                      </SingleSelectOption>
                      <SingleSelectOption value="7d">
                        {formatMessage({ id: 'form-builder.submissions.filter.created.7d', defaultMessage: 'Last 7 days' })}
                      </SingleSelectOption>
                      <SingleSelectOption value="30d">
                        {formatMessage({ id: 'form-builder.submissions.filter.created.30d', defaultMessage: 'Last 30 days' })}
                      </SingleSelectOption>
                    </SingleSelect>
                  </Box>

                  {hasFilters && (
                    <Button variant="tertiary" onClick={handleClearFilters}>
                      {formatMessage({ id: 'form-builder.submissions.filter.clear', defaultMessage: 'Clear filters' })}
                    </Button>
                  )}
                </Flex>
              </Flex>
            </Box>

            {filteredSubmissions.length === 0 ? (
              <Box {...cardProps}>
                <EmptyStateLayout
                  icon={<Download />}
                  content={formatMessage({ id: 'form-builder.submissions.emptyFiltered', defaultMessage: 'No submissions match your filters.' })}
                  action={
                    <Button variant="secondary" onClick={handleClearFilters}>
                      {formatMessage({ id: 'form-builder.submissions.filter.clear', defaultMessage: 'Clear filters' })}
                    </Button>
                  }
                />
              </Box>
            ) : (
              <Grid.Root gap={4}>
                {filteredSubmissions.map((submission) => (
                  <Grid.Item key={submission.id} col={6}>
                    <Card shadow="tableShadow" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                      <CardHeader>
                        <Flex justifyContent="space-between" alignItems="flex-start" gap={4} wrap="wrap">
                          <Box>
                            <Typography variant="beta" textColor="neutral800">
                              {new Date(submission.createdAt).toLocaleString()}
                            </Typography>
                            <Typography textColor="neutral500" variant="pi">
                              {formatMessage({ id: 'form-builder.submissions.itemLabel', defaultMessage: 'Submission #{id}' }, { id: submission.id })}
                            </Typography>
                          </Box>
                          <CardBadge>{submission.id}</CardBadge>
                        </Flex>
                      </CardHeader>
                      <Divider />
                      <CardBody>
                        <Flex direction="column" gap={3} padding={2}>
                          {form?.fields?.map((field, index) => (
                            <React.Fragment key={field.id}>
                              <Box>
                                <Typography fontWeight="bold" textColor="neutral700" variant="epsilon">
                                  {field.label}
                                </Typography>
                                <Box paddingTop={2}>
                                  {formatValue(submission.data?.[field.id], field.type)}
                                </Box>
                              </Box>
                              {index < (form?.fields?.length ?? 0) - 1 && <Divider />}
                            </React.Fragment>
                          ))}

                          {submission.attachments?.length > 0 && (
                            <Box paddingTop={2}>
                              <Divider />
                              <Typography fontWeight="bold" textColor="neutral700" variant="epsilon">
                                {formatMessage({ id: 'form-builder.submissions.attachments', defaultMessage: 'Attachments' })}
                              </Typography>
                              <Flex direction="column" gap={2} paddingTop={2}>
                                {submission.attachments.map((attachment) => (
                                  <Link key={attachment.id} href={attachment.url} isExternal>
                                    <Flex gap={2} alignItems="center">
                                      <Download />
                                      <Typography>{attachment.name}</Typography>
                                      <Tag tone="neutral" size="S">{attachment.mime}</Tag>
                                    </Flex>
                                  </Link>
                                ))}
                              </Flex>
                            </Box>
                          )}
                        </Flex>
                      </CardBody>
                    </Card>
                  </Grid.Item>
                ))}
              </Grid.Root>
            )}
          </Box>
        </Box>
      </Layouts.Content>
    </Layouts.Root>
  );
};

export default FormSubmissions;