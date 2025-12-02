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
  Badge,
} from '@strapi/design-system';
import { Layouts, useAuth } from '@strapi/strapi/admin';
import { Download, ArrowLeft, File } from '@strapi/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetchClient } from '@strapi/strapi/admin';
import { useNotification } from '@strapi/strapi/admin';
import { useIntl } from 'react-intl';

// Get the base URL for uploads
const getFileUrl = (file) => {
  if (!file) return null;
  if (file.url) {
    // If URL is absolute, use it directly
    if (file.url.startsWith('http://') || file.url.startsWith('https://')) {
      return file.url;
    }
    // Otherwise prepend the API base URL
    return `${window.location.origin}${file.url}`;
  }
  return null;
};

// Get appropriate icon based on mime type
const getFileIcon = (mime) => {
  if (!mime) return <File />;
  // Use File icon for all file types since specific icons may not be available
  return <File />;
};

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

  // --- Helper to parse potentially stringified JSON arrays (Repeater Data) ---
  const safeParse = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  };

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
        
        // Flatten data for search (handling stringified JSON from repeaters)
        const fieldValues = Object.values(submission.data || {});
        
        const fieldMatch = fieldValues.some((value) => {
          if (value === null || value === undefined) return false;
          if (typeof value === 'object' || (typeof value === 'string' && value.startsWith('['))) {
             return JSON.stringify(value).toLowerCase().includes(normalizedTerm);
          }
          return String(value).toLowerCase().includes(normalizedTerm);
        });

        matchesTerm = createdAtString.includes(normalizedTerm) || idMatch || fieldMatch;
      }

      return matchesTerm && matchesDate;
    });
  }, [submissions, searchTerm, dateFilter]);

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

  // --- Render Functions ---

  const renderFileAttachment = (file) => {
    const fileUrl = getFileUrl(file);
    if (!fileUrl) return null;

    const isImage = file.mime?.startsWith('image/');
    const fileName = file.name || 'Download file';
    const fileExt = fileName.split('.').pop()?.toUpperCase() || '';
    const fileSize = file.size ? `${(file.size / 1024).toFixed(1)} KB` : '';
    
    return (
      <Box
        key={file.id || file.url}
        background="neutral0"
        padding={3}
        hasRadius
        borderColor="neutral200"
        borderStyle="solid"
        borderWidth="1px"
        style={{ marginBottom: '8px' }}
      >
        <Flex gap={3} alignItems="center">
          {isImage ? (
            <Box
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '6px',
                overflow: 'hidden',
                flexShrink: 0,
                border: '1px solid #e0e0e0',
              }}
            >
              <img
                src={fileUrl}
                alt={fileName}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
              />
            </Box>
          ) : (
            <Box
              background="primary100"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <File style={{ width: '20px', height: '20px', color: '#4945ff' }} />
            </Box>
          )}
          <Box style={{ flex: 1, minWidth: 0 }}>
            <Typography 
              fontWeight="semiBold" 
              textColor="neutral800"
              style={{ 
                display: 'block',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '200px',
              }}
            >
              {fileName}
            </Typography>
            <Flex gap={2} alignItems="center">
              {fileExt && (
                <Typography variant="pi" textColor="neutral500" style={{ textTransform: 'uppercase' }}>
                  {fileExt}
                </Typography>
              )}
              {fileSize && (
                <Typography variant="pi" textColor="neutral400">
                  • {fileSize}
                </Typography>
              )}
            </Flex>
          </Box>
          <Link href={fileUrl} isExternal style={{ flexShrink: 0 }}>
            <Button variant="secondary" size="S" startIcon={<Download />}>
              Download
            </Button>
          </Link>
        </Flex>
      </Box>
    );
  };

  const renderSimpleValue = (value, fieldType) => {
    if (value === null || value === undefined || value === '') {
      return <Typography textColor="neutral400" variant="pi">—</Typography>;
    }

    switch (fieldType) {
      case 'boolean':
        return (
          <Badge active={value}>
            {value ? 'Yes' : 'No'}
          </Badge>
        );
      case 'date':
        return (
          <Typography variant="omega" textColor="neutral700">
            {new Date(value).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </Typography>
        );
      case 'datetime':
        return (
          <Typography variant="omega" textColor="neutral700">
            {new Date(value).toLocaleString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Typography>
        );
      case 'time':
        return <Typography variant="omega" textColor="neutral700">{value}</Typography>;
      case 'upload':
        // Handle array of files
        if (Array.isArray(value) && value.length > 0) {
          return (
            <Box>
              {value.map((file, index) => {
                const fileData = typeof file === 'object' ? file : { url: file };
                return (
                  <Box key={index}>
                    {renderFileAttachment(fileData)}
                  </Box>
                );
              })}
            </Box>
          );
        }
        // Handle single file object
        if (value && typeof value === 'object' && (value.url || value.id)) {
          return renderFileAttachment(value);
        }
        // Handle string URL
        if (typeof value === 'string' && value.length > 0) {
          return renderFileAttachment({ url: value, name: 'Download file' });
        }
        return <Typography textColor="neutral400" variant="pi">—</Typography>;
      case 'select':
      case 'radio':
        if (typeof value === 'object') {
          return (
            <Tag size="S">
              {value.label || value.value || '-'}
            </Tag>
          );
        }
        return <Tag size="S">{String(value)}</Tag>;
      case 'multiselect':
        if (Array.isArray(value) && value.length > 0) {
          return (
            <Flex gap={1} wrap="wrap">
              {value.map((v, i) => (
                <Tag key={i} size="S">
                  {typeof v === 'object' ? (v.label || v.value) : v}
                </Tag>
              ))}
            </Flex>
          );
        }
        return <Typography textColor="neutral400" variant="pi">—</Typography>;
      case 'email':
        return (
          <Link href={`mailto:${value}`}>
            <Typography variant="omega" textColor="primary600">{String(value)}</Typography>
          </Link>
        );
      case 'phone':
        return (
          <Link href={`tel:${value}`}>
            <Typography variant="omega" textColor="primary600">{String(value)}</Typography>
          </Link>
        );
      case 'url':
        return (
          <Link href={value} isExternal>
            <Typography variant="omega" textColor="primary600" ellipsis>{String(value)}</Typography>
          </Link>
        );
      case 'textarea':
        return (
          <Box
            background="neutral100"
            padding={3}
            hasRadius
            style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
          >
            <Typography variant="omega" textColor="neutral700">{String(value)}</Typography>
          </Box>
        );
      default:
        if (typeof value === 'object') {
          return (
            <Typography variant="omega" textColor="neutral700">
              {JSON.stringify(value, null, 2)}
            </Typography>
          );
        }
        return <Typography variant="omega" textColor="neutral700">{String(value)}</Typography>;
    }
  };

  // --- CHANGED: Now accepts the entire submission data object ---
  const formatValue = (field, allSubmissionData) => {
    
    // 1. Handle Section (Recursively pass all data down)
    if (field.type === 'section') {
       const sectionChildFields = field.childFields || [];
       // Check if any child field has data
       const hasData = sectionChildFields.some(child => {
         const val = allSubmissionData?.[child.id];
         return val !== null && val !== undefined && val !== '';
       });

       return (
         <Box 
           background="neutral100" 
           padding={4} 
           hasRadius 
           borderStyle="solid" 
           borderWidth="1px" 
           borderColor="neutral200"
         >
            <Typography 
              variant="sigma" 
              fontWeight="bold" 
              textColor="primary600" 
              textTransform="uppercase" 
              style={{ letterSpacing: '0.5px', marginBottom: '12px', display: 'block' }}
            >
               {field.label}
            </Typography>
            {sectionChildFields.length === 0 ? (
              <Typography textColor="neutral400" variant="pi">(No fields in this section)</Typography>
            ) : (
              <Grid.Root gap={4}>
                 {sectionChildFields.map(child => (
                    <Grid.Item key={child.id} col={child.type === 'textarea' || child.type === 'upload' || child.type === 'repeater' ? 12 : 6}>
                       <Box>
                          <Typography 
                            variant="pi" 
                            fontWeight="semiBold" 
                            textColor="neutral600" 
                            style={{ marginBottom: '4px', display: 'block' }}
                          >
                             {child.label || child.id}
                             {child.required && <span style={{ color: '#d02b20', marginLeft: '4px' }}>*</span>}
                          </Typography>
                          {/* Pass the WHOLE data object recursively */}
                          {formatValue(child, allSubmissionData)} 
                       </Box>
                    </Grid.Item>
                 ))}
              </Grid.Root>
            )}
         </Box>
       )
    }

    // 2. Extract specific value for this field (Standard or Repeater)
    const rawValue = allSubmissionData?.[field.id];

    // 3. Handle Repeater
    if (field.type === 'repeater') {
      const value = safeParse(rawValue);

      if (Array.isArray(value) && value.length > 0) {
        return (
          <Flex direction="column" gap={3}>
            {value.map((row, rowIndex) => (
              <Box
                key={rowIndex}
                background="neutral0"
                padding={4}
                hasRadius
                borderColor="primary200"
                borderStyle="solid"
                borderWidth="1px"
                shadow="filterShadow"
              >
                <Flex alignItems="center" gap={2} style={{ marginBottom: '12px' }}>
                  <Badge active>Entry #{rowIndex + 1}</Badge>
                </Flex>
                <Grid.Root gap={4}>
                  {(field.childFields || []).map((child) => (
                    <Grid.Item key={child.id} col={6}>
                      <Box>
                        <Typography 
                          variant="pi" 
                          fontWeight="semiBold" 
                          textColor="neutral600"
                          style={{ marginBottom: '4px', display: 'block' }}
                        >
                          {child.label || child.id}
                        </Typography>
                        {renderSimpleValue(row[child.id], child.type)}
                      </Box>
                    </Grid.Item>
                  ))}
                </Grid.Root>
              </Box>
            ))}
          </Flex>
        );
      }
      return <Typography textColor="neutral400" variant="pi">(No entries)</Typography>;
    }

    // 4. Handle Standard Fields
    return renderSimpleValue(rawValue, field.type);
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
                      <CardHeader style={{ background: 'linear-gradient(135deg, #4945ff 0%, #7b79ff 100%)' }}>
                        <Flex justifyContent="space-between" alignItems="center" gap={4} wrap="wrap">
                          <Box>
                            <Typography variant="beta" textColor="neutral0" fontWeight="bold">
                              {new Date(submission.createdAt).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })}
                              {' '}
                              <Typography as="span" textColor="neutral0" variant="omega">
                                {new Date(submission.createdAt).toLocaleTimeString(undefined, {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </Typography>
                            </Typography>
                            <Typography textColor="neutral100" variant="pi">
                              {formatMessage({ id: 'form-builder.submissions.itemLabel', defaultMessage: 'Submission #{id}' }, { id: submission.id })}
                            </Typography>
                          </Box>
                          <CardBadge style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }}>
                            #{submission.id}
                          </CardBadge>
                        </Flex>
                      </CardHeader>
                      <CardBody style={{ flex: 1, overflow: 'auto' }}>
                        <Flex direction="column" gap={4} padding={2}>
                          {form?.fields?.map((field, index) => (
                            <Box key={field.id}>
                              <Flex 
                                alignItems="center" 
                                gap={2} 
                                style={{ marginBottom: '8px' }}
                              >
                                <Typography 
                                  fontWeight="bold" 
                                  textColor="neutral800" 
                                  variant="delta"
                                  style={{ textTransform: 'capitalize' }}
                                >
                                  {field.label}
                                </Typography>
                                {field.required && (
                                  <Tag size="S" tone="danger">Required</Tag>
                                )}
                              </Flex>
                              <Box 
                                paddingLeft={3} 
                                style={{ 
                                  borderLeft: '3px solid #4945ff',
                                  paddingTop: '4px',
                                  paddingBottom: '4px',
                                }}
                              >
                                {/* CHANGED: Passing entire submission.data object */}
                                {formatValue(field, submission.data)}
                              </Box>
                              {index < (form?.fields?.length ?? 0) - 1 && (
                                <Box paddingTop={4}>
                                  <Divider />
                                </Box>
                              )}
                            </Box>
                          ))}

                          {/* Attachments Section */}
                          {submission.attachments?.length > 0 && (
                            <Box paddingTop={3}>
                              <Divider />
                              <Box paddingTop={3}>
                                <Flex alignItems="center" gap={2} style={{ marginBottom: '12px' }}>
                                  <Download />
                                  <Typography fontWeight="bold" textColor="neutral800" variant="delta">
                                    {formatMessage({ id: 'form-builder.submissions.attachments', defaultMessage: 'Attachments' })}
                                  </Typography>
                                  <Badge>{submission.attachments.length}</Badge>
                                </Flex>
                                <Flex direction="column" gap={2}>
                                  {submission.attachments.map((attachment) => renderFileAttachment(attachment))}
                                </Flex>
                              </Box>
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