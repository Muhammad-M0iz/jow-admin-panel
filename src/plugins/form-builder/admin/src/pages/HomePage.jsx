import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Grid,
  Table,
  Thead,
  Tbody,
  Tr,
  Td,
  Th,
  Button,
  Link,
  Flex,
  EmptyStateLayout,
  Loader,
  Tag,
} from '@strapi/design-system';
import { Layouts, useAuth } from '@strapi/strapi/admin';
import { Plus, Download, ArrowRight, Trash } from '@strapi/icons';
import { useIntl } from 'react-intl';
import { NavLink, useNavigate } from 'react-router-dom';
import { useFetchClient } from '@strapi/strapi/admin';
import { useNotification } from '@strapi/strapi/admin';

const HomePage = () => {
  const { formatMessage } = useIntl();
  const push = useNavigate();
  const { get, del } = useFetchClient();
  const { toggleNotification } = useNotification();
  const [forms, setForms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);
  const [exportingId, setExportingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const token = useAuth('plugin::form-builder.form', (value) => value.token);

  const contentLayoutStyles = {
    maxWidth: '1120px',
    margin: '0 auto',
    display: 'grid',
    gap: '32px',
  };

  const cardProps = {
    background: 'neutral0',
    padding: 6,
    shadow: 'tableShadow',
    hasRadius: true,
    borderColor: 'neutral150',
    borderWidth: '1px',
    borderStyle: 'solid',
  };

  const fetchForms = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await get('/form-builder/forms');
      setForms(data);
    } catch (err) {
      console.error(err);
      toggleNotification({
        type: 'warning',
        message: formatMessage({ id: 'form-builder.notifications.forms.loadError', defaultMessage: 'Failed to fetch forms.' }),
      });
    } finally {
      setIsLoading(false);
    }
  }, [get, toggleNotification, formatMessage]);

  const fetchTemplates = useCallback(async () => {
    setIsLoadingTemplates(true);
    try {
      const { data } = await get('/form-builder/templates');
      setTemplates(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      toggleNotification({
        type: 'warning',
        message: formatMessage({ id: 'form-builder.notifications.templates.loadError', defaultMessage: 'Failed to fetch templates.' }),
      });
    } finally {
      setIsLoadingTemplates(false);
    }
  }, [get, toggleNotification, formatMessage]);

  useEffect(() => {
    fetchForms();
    fetchTemplates();
  }, [fetchForms, fetchTemplates]);

  const handleExport = async (formId) => {
    if (!token) {
      toggleNotification({
        type: 'warning',
        message: formatMessage({ id: 'form-builder.token.missing', defaultMessage: 'Missing authentication token. Please reload the admin panel.' }),
      });
      return;
    }

    try {
      setExportingId(formId);
      const response = await fetch(`/form-builder/forms/${formId}/export`,{
        headers:{
          Authorization: `Bearer ${token}`
        }
      });
      if (!response.ok) {
        toggleNotification({
          type: 'warning',
          message: formatMessage({ id: 'form-builder.notifications.exportError', defaultMessage: 'Failed to export submissions.' }),
        });
        return;
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `form-submissions-${formId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      toggleNotification({
        type: 'warning',
        message: formatMessage({ id: 'form-builder.notifications.exportError', defaultMessage: 'Failed to export submissions.' }),
      });
    } finally {
      setExportingId(null);
    }
  };

  const handleDelete = async (form) => {
    const confirmed = window.confirm(
      formatMessage(
        { id: 'form-builder.confirmations.delete', defaultMessage: 'Are you sure you want to delete "{name}"?' },
        { name: form.name }
      )
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(form.documentId);
      await del(`/form-builder/forms/${form.documentId}`);
      setForms((prevForms) => prevForms.filter((item) => item.documentId !== form.documentId));
      toggleNotification({
        type: 'success',
        message: formatMessage({
          id: 'form-builder.notifications.forms.deleteSuccess',
          defaultMessage: 'Form deleted successfully.',
        }),
      });
    } catch (err) {
      console.error(err);
      toggleNotification({
        type: 'warning',
        message: formatMessage({
          id: 'form-builder.notifications.forms.deleteError',
          defaultMessage: 'An error occurred while deleting the form.',
        }),
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Layouts.Root>
      <Layouts.Header
        title={formatMessage({ id: 'form-builder.title', defaultMessage: 'Form Builder' })}
        subtitle={formatMessage({
          id: 'form-builder.description',
          defaultMessage: 'Manage your forms and submissions',
        })}
        primaryAction={
          <Button
            onClick={() => push('/plugins/form-builder/create')}
            startIcon={<Plus />}
          >
            {formatMessage({
              id: 'form-builder.create',
              defaultMessage: 'Create new form',
            })}
          </Button>
        }
      />
      <Layouts.Content>
        <Box background="neutral100" paddingTop={6} paddingBottom={10}>
          <Box style={contentLayoutStyles}>
            <Box {...cardProps}>
              <Flex direction="column" gap={6}>
                <Box>
                  <Typography as="h3" variant="beta" textColor="neutral800">
                    {formatMessage({ id: 'form-builder.templates.title', defaultMessage: 'Start with a template' })}
                  </Typography>
                  <Typography as="p" textColor="neutral600" paddingTop={2}>
                    {formatMessage({ id: 'form-builder.templates.subtitle', defaultMessage: 'Use a pre-built form as your starting point, then customise anything you need.' })}
                  </Typography>
                </Box>

                {isLoadingTemplates ? (
                  <Flex justifyContent="center" paddingTop={2}>
                    <Loader>{formatMessage({ id: 'form-builder.loading.templates', defaultMessage: 'Loading templates' })}</Loader>
                  </Flex>
                ) : templates.length === 0 ? (
                  <EmptyStateLayout
                    icon={<Plus />}
                    content={formatMessage({
                      id: 'form-builder.templates.empty',
                      defaultMessage: 'No templates available yet. Create a form from scratch and save it for reuse.',
                    })}
                    action={
                      <Button startIcon={<Plus />} onClick={() => push('/plugins/form-builder/create')}>
                        {formatMessage({ id: 'form-builder.create', defaultMessage: 'Create new form' })}
                      </Button>
                    }
                  />
                ) : (
                  <Grid.Root gap={4}>
                    {templates.map((template) => (
                      <Grid.Item key={template.id} col={6}>
                        <Box
                          padding={5}
                          background="neutral100"
                          hasRadius
                          shadow="tableShadow"
                          borderColor="neutral150"
                          borderStyle="solid"
                          borderWidth="1px"
                          height="100%"
                          display="flex"
                          flexDirection="column"
                          gap={4}
                        >
                          <Flex justifyContent="space-between" alignItems="flex-start" gap={3} wrap="wrap">
                            <Box>
                              <Typography as="h4" variant="delta" textColor="neutral800">
                                {template.name}
                              </Typography>
                              <Typography variant="pi" textColor="neutral500" paddingTop={1}>
                                {formatMessage(
                                  { id: 'form-builder.templates.fieldsCount', defaultMessage: '{count} fields' },
                                  { count: template.fields?.length ?? 0 }
                                )}
                              </Typography>
                            </Box>
                            <Flex alignItems="center" gap={2}>
                              {template.category ? <Tag tone="secondary" size="S">{template.category}</Tag> : null}
                              <Button
                                variant="secondary"
                                size="S"
                                endIcon={<ArrowRight />}
                                onClick={() => push(`/plugins/form-builder/create?template=${template.id}`)}
                              >
                                {formatMessage({ id: 'form-builder.templates.use', defaultMessage: 'Use template' })}
                              </Button>
                            </Flex>
                          </Flex>
                          <Typography as="p" textColor="neutral600">
                            {template.description}
                          </Typography>
                        </Box>
                      </Grid.Item>
                    ))}
                  </Grid.Root>
                )}
              </Flex>
            </Box>

            <Box {...cardProps}>
              <Flex alignItems="center" justifyContent="space-between" wrap="wrap" gap={3} paddingBottom={4}>
                <Box>
                  <Typography as="h3" variant="beta" textColor="neutral800">
                    {formatMessage({ id: 'form-builder.forms.title', defaultMessage: 'My forms' })}
                  </Typography>
                  <Typography as="p" textColor="neutral500" paddingTop={1}>
                    {formatMessage({ id: 'form-builder.forms.subtitle', defaultMessage: 'All published and draft forms in your workspace.' })}
                  </Typography>
                </Box>
                <Button
                  variant="secondary"
                  startIcon={<Plus />}
                  onClick={() => push('/plugins/form-builder/create')}
                >
                  {formatMessage({ id: 'form-builder.quickCreate', defaultMessage: 'New form' })}
                </Button>
              </Flex>

              {isLoading ? (
                <Flex justifyContent="center" paddingTop={6}>
                  <Loader>{formatMessage({ id: 'form-builder.loading.forms', defaultMessage: 'Loading forms' })}</Loader>
                </Flex>
              ) : forms.length === 0 ? (
                <EmptyStateLayout
                  icon={<Plus />}
                  content={formatMessage({
                    id: 'form-builder.emptyState.content',
                    defaultMessage: 'You have no forms yet. Start by creating your first form.',
                  })}
                  action={
                    <Button startIcon={<Plus />} onClick={() => push('/plugins/form-builder/create')}>
                      {formatMessage({ id: 'form-builder.create', defaultMessage: 'Create new form' })}
                    </Button>
                  }
                />
              ) : (
                <Table colCount={4} rowCount={forms.length}>
                  <Thead>
                    <Tr>
                      <Th>
                        <Typography variant="sigma" textColor="neutral600">{formatMessage({ id: 'form-builder.table.formName', defaultMessage: 'Form Name' })}</Typography>
                      </Th>
                      <Th>
                        <Typography variant="sigma" textColor="neutral600">{formatMessage({ id: 'form-builder.table.submissions', defaultMessage: 'Submissions' })}</Typography>
                      </Th>
                      <Th>
                        <Typography variant="sigma" textColor="neutral600">{formatMessage({ id: 'form-builder.table.createdAt', defaultMessage: 'Created At' })}</Typography>
                      </Th>
                      <Th>
                        <Typography variant="sigma" textColor="neutral600">{formatMessage({ id: 'form-builder.table.actions', defaultMessage: 'Actions' })}</Typography>
                      </Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {forms.map((form) => (
                      <Tr key={form.id}>
                        <Td>
                          <Flex direction="column" gap={1} alignItems="flex-start">
                            <Typography fontWeight="bold" textColor="neutral800">{form.name}</Typography>
                            <Link as={NavLink} to={`/plugins/form-builder/forms/${form.documentId}`}>
                              {formatMessage({ id: 'form-builder.actions.edit', defaultMessage: 'Edit form' })}
                            </Link>
                          </Flex>
                        </Td>
                        <Td>
                          <Tag tone="secondary">{form.submissions_count}</Tag>
                        </Td>
                        <Td>
                          <Typography textColor="neutral600">
                            {new Date(form.createdAt).toLocaleDateString()}
                          </Typography>
                        </Td>
                        <Td>
                          <Flex gap={2} alignItems="center" wrap="wrap">
                            <Button
                              variant="secondary"
                              startIcon={<Download />}
                              loading={exportingId === form.documentId}
                              disabled={exportingId === form.documentId}
                              onClick={() => handleExport(form.documentId)}
                            >
                              {formatMessage({ id: 'form-builder.actions.export', defaultMessage: 'Export' })}
                            </Button>
                            <Button
                              variant="tertiary"
                              endIcon={<ArrowRight />}
                              onClick={() => push(`/plugins/form-builder/submissions/${form.documentId}`)}
                            >
                              {formatMessage({ id: 'form-builder.actions.viewSubmissions', defaultMessage: 'Submissions' })}
                            </Button>
                            <Button
                              variant="danger-light"
                              startIcon={<Trash />}
                              loading={deletingId === form.documentId}
                              disabled={deletingId === form.documentId}
                              onClick={() => handleDelete(form)}
                            >
                              {formatMessage({ id: 'form-builder.actions.delete', defaultMessage: 'Delete' })}
                            </Button>
                          </Flex>
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              )}
            </Box>
          </Box>
        </Box>
      </Layouts.Content>
    </Layouts.Root>
  );
};

export default HomePage;