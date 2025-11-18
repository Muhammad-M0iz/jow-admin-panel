import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  TextInput,
  SingleSelect,
  SingleSelectOption,
  Button,
  Flex,
  Grid,
  Divider,
  Loader,
  EmptyStateLayout,
  Tag,
} from '@strapi/design-system';
import { Layouts } from '@strapi/strapi/admin';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useIntl } from 'react-intl';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useFetchClient } from '@strapi/strapi/admin';
import { useNotification } from '@strapi/strapi/admin';
import { Trash, Plus, Drag, ArrowLeft, Check } from '@strapi/icons';

const FIELD_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'email', label: 'Email' },
  { value: 'select', label: 'Select' },
  { value: 'upload', label: 'File Upload' },
  { value: 'date', label: 'Date' },
  { value: 'time', label: 'Time' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'radio', label: 'Radio' },
  { value: 'phone', label: 'Phone' },
  { value: 'multiselect', label: 'Multi Select' },
  { value: 'url', label: 'URL' },
];


const SortableField = ({ field, index, updateField, removeField, formatMessage }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: field.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const typeLabel = FIELD_TYPES.find((type) => type.value === field.type)?.label ?? field.type;

  return (
    <Box
      ref={setNodeRef}
      style={style}
      background="neutral0"
      hasRadius
      shadow="tableShadow"
      borderColor={isDragging ? 'primary500' : 'neutral150'}
      borderStyle="solid"
      borderWidth="1px"
      padding={4}
    >
      <Flex justifyContent="space-between" alignItems="flex-start" gap={4}>
        <Flex gap={3} alignItems="center">
          <Box {...attributes} {...listeners} cursor="move" padding={2} background="neutral100" hasRadius>
            <Drag width="1rem" />
          </Box>
          <Box>
            <Typography variant="epsilon" fontWeight="bold" textColor="neutral800">
              {field.label || formatMessage({ id: 'form-builder.field.untitled', defaultMessage: 'Untitled field' })}
            </Typography>
            <Flex gap={2} paddingTop={1} alignItems="center">
              <Tag tone="neutral" size="S">{typeLabel}</Tag>
              {field.required ? (
                <Tag tone="danger" size="S">
                  {formatMessage({ id: 'form-builder.field.required', defaultMessage: 'Required' })}
                </Tag>
              ) : null}
            </Flex>
          </Box>
        </Flex>
        <Button
          variant="tertiary"
          size="S"
          startIcon={<Trash />}
          onClick={() => removeField(index)}
        >
          {formatMessage({ id: 'form-builder.field.remove', defaultMessage: 'Remove field' })}
        </Button>
      </Flex>

      <Divider paddingTop={4} />

      <Box paddingTop={4}>
        <Grid.Root gap={4}>
          <Grid.Item col={6}>
            <TextInput
              placeholder={formatMessage({ id: 'form-builder.field.name.placeholder', defaultMessage: 'Field name' })}
              label={formatMessage({ id: 'form-builder.field.nameLabel', defaultMessage: 'Display label' })}
              name={`fields.${index}.label`}
              required
              value={field.label}
              onChange={(e) => updateField(index, { label: e.target.value })}
            />
          </Grid.Item>

          <Grid.Item col={3}>
            <SingleSelect
              label={formatMessage({ id: 'form-builder.field.type', defaultMessage: 'Type' })}
              required
              value={field.type}
              onChange={(value) => updateField(index, { type: value })}
            >
              {FIELD_TYPES.map((type) => (
                <SingleSelectOption key={type.value} value={type.value}>
                  {type.label}
                </SingleSelectOption>
              ))}
            </SingleSelect>
          </Grid.Item>

          <Grid.Item col={3}>
            <SingleSelect
              label={formatMessage({ id: 'form-builder.field.requiredLabel', defaultMessage: 'Required' })}
              value={field.required ? 'true' : 'false'}
              onChange={(value) => updateField(index, { required: value === 'true' })}
            >
              <SingleSelectOption value="true">
                {formatMessage({ id: 'form-builder.field.requiredTrue', defaultMessage: 'Yes' })}
              </SingleSelectOption>
              <SingleSelectOption value="false">
                {formatMessage({ id: 'form-builder.field.requiredFalse', defaultMessage: 'No' })}
              </SingleSelectOption>
            </SingleSelect>
          </Grid.Item>
        </Grid.Root>

        {field.type === 'select' || field.type === 'radio' || field.type === 'multiselect' ? (
          <Box paddingTop={4}>
            <TextInput
              label={formatMessage({ id: 'form-builder.field.options', defaultMessage: 'Options' })}
              placeholder={formatMessage({ id: 'form-builder.field.options.placeholder', defaultMessage: 'Enter comma-separated options' })}
              name={`fields.${index}.options`}
              value={field.options?.join(', ') || ''}
              onChange={(e) =>
                updateField(index, { options: e.target.value.split(',').map((o) => o.trim()) })
              }
              hint={formatMessage({ id: 'form-builder.field.options.hint', defaultMessage: 'Separate options with commas' })}
            />
          </Box>
        ) : null}

        {field.type !== 'hidden' && (
          <Box paddingTop={4}>
            <TextInput
              label={formatMessage({ id: 'form-builder.field.placeholder', defaultMessage: 'Placeholder' })}
              placeholder={formatMessage({ id: 'form-builder.field.placeholder.placeholder', defaultMessage: 'Enter placeholder text' })}
              name={`fields.${index}.placeholder`}
              value={field.placeholder || ''}
              onChange={(e) =>
                updateField(index, { placeholder: e.target.value })
              }
            />
          </Box>
        )}
      </Box>
    </Box>
  );
};

const FormBuilder= () => {
  const { id } = useParams();
  const push = useNavigate();
  const location = useLocation();
  const { formatMessage } = useIntl();
  const { get, post, put } = useFetchClient();
  const { toggleNotification } = useNotification();

  const [formName, setFormName] = useState('');
  const [fields, setFields] = useState([]);
  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const templateId = !id ? new URLSearchParams(location.search).get('template') : null;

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

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const loadForm = useCallback(async () => {
    try {
      setIsFetching(true);
      const { data } = await get(`/form-builder/forms/${id}`);
      setFormName(data.name);
      setFields(data.fields || []);
    } catch (err) {
      toggleNotification({
        type: 'warning',
        message: formatMessage({ id: 'form-builder.notifications.form.loadError', defaultMessage: 'Failed to load form.' }),
      });
    } finally {
      setIsFetching(false);
    }
  }, [get, id, toggleNotification, formatMessage]);

  useEffect(() => {
    if (id) {
      loadForm();
    }
  }, [id, loadForm]);

  useEffect(() => {
    if (!templateId || id) {
      return;
    }

    let isMounted = true;

    const loadTemplate = async () => {
      try {
        setIsFetching(true);
        const { data } = await get(`/form-builder/templates/${templateId}`);
        if (!isMounted) {
          return;
        }

        setFormName(data?.name || '');
        const templateFields = Array.isArray(data?.fields)
          ? data.fields.map((field, index) => ({
              ...field,
              id: field.id || `template_field_${index}_${Date.now()}`,
            }))
          : [];
        setFields(templateFields);
      } catch (err) {
        if (isMounted) {
          toggleNotification({
            type: 'warning',
            message: formatMessage({
              id: 'form-builder.notifications.template.loadError',
              defaultMessage: 'Failed to load template.',
            }),
          });
        }
      } finally {
        if (isMounted) {
          setIsFetching(false);
        }
      }
    };

    loadTemplate();

    return () => {
      isMounted = false;
    };
  }, [templateId, id, get, toggleNotification, formatMessage]);

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setFields((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const addField = () => {
    const newField = {
      id: `field_${Date.now()}`,
      type: 'text',
      label: '',
      required: false,
    };
    setFields([...fields, newField]);
  };

  const removeField = (index) => {
    const newFields = [...fields];
    newFields.splice(index, 1);
    setFields(newFields);
  };

  const updateField = (index, updates) => {
    const newFields = [...fields];
    newFields[index] = { ...newFields[index], ...updates };
    setFields(newFields);
  };

  const handleSubmit = async () => {
    try {
      if (!formName.trim()) {
        toggleNotification({
          type: 'warning',
          message: formatMessage({ id: 'form-builder.validation.name', defaultMessage: 'Give your form a name before saving. habibi' }),
        });
        return;
      }

      setIsSaving(true);
      const formData = {
        name: formName,
        fields,
      };

      if (id) {
        await put(`/form-builder/forms/${id}`, formData);
      } else {
        await post('/form-builder/forms', formData);
      }

      toggleNotification({
        type: 'success',
        message: id
          ? formatMessage({ id: 'form-builder.notifications.form.updateSuccess', defaultMessage: 'Form updated successfully.' })
          : formatMessage({ id: 'form-builder.notifications.form.createSuccess', defaultMessage: 'Form created successfully.' }),
      });
      push('/plugins/form-builder');
    } catch (err) {
      toggleNotification({
        type: 'warning',
        message: formatMessage({ id: 'form-builder.notifications.form.saveError', defaultMessage: 'Failed to save form.' }),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Layouts.Root>
      <Layouts.Header
        navigationAction={
          <Button
            variant="tertiary"
            startIcon={<ArrowLeft />}
            onClick={() => push('/plugins/form-builder')}
          >
            {formatMessage({ id: 'form-builder.actions.back', defaultMessage: 'Back to forms' })}
          </Button>
        }
        title={id ? formatMessage({ id: 'form-builder.edit.title', defaultMessage: 'Edit Form' }) : formatMessage({ id: 'form-builder.create.title', defaultMessage: 'Create Form' })}
        primaryAction={
          <Button
            startIcon={<Check />}
            loading={isSaving}
            disabled={isSaving}
            onClick={handleSubmit}
          >
            {formatMessage({ id: 'form-builder.actions.save', defaultMessage: 'Save changes' })}
          </Button>
        }
      />
      <Layouts.Content>
        <Box background="neutral100" paddingTop={6} paddingBottom={10}>
          <Box style={contentLayoutStyles}>
            <Box {...cardProps}>
              <Box paddingBottom={4}>
                <Typography as="h3" variant="beta" textColor="neutral800">
                  {formatMessage({ id: 'form-builder.sections.details', defaultMessage: 'Form details' })}
                </Typography>
                <Box paddingTop={2}>
                  <Typography as="p" textColor="neutral600">
                    {formatMessage({ id: 'form-builder.sections.details.hint', defaultMessage: 'Name your form and configure its fields below.' })}
                  </Typography>
                </Box>
              </Box>

              <Grid.Root gap={4}>
                <Grid.Item col={6}>
                  <TextInput
                    name="formName"
                    label={formatMessage({ id: 'form-builder.fields.name', defaultMessage: 'Form name' })}
                    placeholder={formatMessage({ id: 'form-builder.fields.name.placeholder', defaultMessage: 'My contact form' })}
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                </Grid.Item>
              </Grid.Root>
            </Box>

            <Box {...cardProps}>
              <Flex justifyContent="space-between" alignItems="flex-start" paddingBottom={4} gap={4} wrap="wrap">
                <Box paddingBottom={2} style={{ flex: '1 1 280px', minWidth: '18rem' }}>
                  <Typography as="h3" variant="beta" textColor="neutral800">
                    {formatMessage({ id: 'form-builder.sections.fields', defaultMessage: 'Form fields' })}
                  </Typography>
                  <Box paddingTop={2}>
                    <Typography as="p" textColor="neutral600">
                      {formatMessage({ id: 'form-builder.sections.fields.hint', defaultMessage: 'Drag to reorder and customise the inputs end-users will see.' })}
                    </Typography>
                  </Box>
                </Box>
                <Box alignSelf="flex-start">
                  <Button
                    variant="secondary"
                    startIcon={<Plus />}
                    onClick={addField}
                  >
                    {formatMessage({ id: 'form-builder.actions.addField', defaultMessage: 'Add field' })}
                  </Button>
                </Box>
              </Flex>

              <Divider />

              {isFetching ? (
                <Flex paddingTop={6} justifyContent="center">
                  <Loader>
                    {formatMessage({
                      id: templateId ? 'form-builder.loading.template' : 'form-builder.loading.form',
                      defaultMessage: templateId ? 'Loading template' : 'Loading form',
                    })}
                  </Loader>
                </Flex>
              ) : (
                <>
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={fields.map((f) => f.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <Flex direction="column" gap={4} paddingTop={4}>
                        {fields.map((field, index) => (
                          <SortableField
                            key={field.id}
                            field={field}
                            index={index}
                            updateField={updateField}
                            removeField={removeField}
                            formatMessage={formatMessage}
                          />
                        ))}
                      </Flex>
                    </SortableContext>
                  </DndContext>

                  {fields.length === 0 && (
                    <Box
                      marginTop={6}
                      background="neutral100"
                      hasRadius
                      borderStyle="dashed"
                      borderWidth="1px"
                      borderColor="neutral200"
                      padding={8}
                    >
                      <EmptyStateLayout
                        icon={<Plus />}
                        content={formatMessage({
                          id: 'form-builder.empty.fields',
                          defaultMessage: 'No fields yet. Add your first field to start building the form.',
                        })}
                        action={
                          <Button startIcon={<Plus />} onClick={addField} variant="primary">
                            {formatMessage({ id: 'form-builder.actions.addField', defaultMessage: 'Add field' })}
                          </Button>
                        }
                      />
                    </Box>
                  )}
                </>
              )}
            </Box>
          </Box>
        </Box>
      </Layouts.Content>
    </Layouts.Root>
  );
};

export default FormBuilder;