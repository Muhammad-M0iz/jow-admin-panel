import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  TextInput,
  Textarea, // <--- Added import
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
import { 
  Trash, 
  Plus, 
  Drag, 
  ArrowLeft, 
  Check, 
  ChevronUp, 
  ChevronDown 
} from '@strapi/icons';

// 1. All available field types
const ALL_FIELD_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'textarea', label: 'Text Area' },
  { value: 'number', label: 'Number' },
  { value: 'email', label: 'Email' },
  { value: 'select', label: 'Select' },
  { value: 'multiselect', label: 'Multi Select' },
  { value: 'radio', label: 'Radio' },
  { value: 'date', label: 'Date' },
  { value: 'time', label: 'Time' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'upload', label: 'File Upload' },
  { value: 'phone', label: 'Phone' },
  { value: 'url', label: 'URL' },
  { value: 'cnic', label: 'CNIC (Pakistan)' },
  { value: 'repeater', label: 'Repeater (Group)' },
  { value: 'statement', label: 'Statement / Oath' }
];

// 2. Types allowed inside a Repeater
const REPEATER_COLUMN_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'date', label: 'Date' },
  { value: 'select', label: 'Select' },
  { value: 'cnic', label: 'CNIC' },
];

// --- Sub-Component: Field Configuration (Inside Section) ---
const FieldConfig = ({ field, index, updateField, removeField, moveField, totalFields }) => {
  return (
    <Box
      background="neutral0"
      padding={4}
      hasRadius
      shadow="filterShadow"
      borderColor="neutral200"
      borderStyle="solid"
      borderWidth="1px"
    >
      <Flex justifyContent="space-between" alignItems="flex-start" paddingBottom={3}>
        <Flex gap={2} alignItems="center">
          <Tag tone={field.type === 'repeater' ? 'secondary' : 'neutral'}>
             {ALL_FIELD_TYPES.find(t => t.value === field.type)?.label || field.type}
          </Tag>
          {field.label && <Typography variant="pi" fontWeight="bold">{field.label}</Typography>}
        </Flex>
        
        <Flex gap={2}>
            {/* Move Up */}
            <Button
              variant="tertiary"
              size="S"
              disabled={index === 0}
              onClick={() => moveField(index, -1)}
              startIcon={<ChevronUp />}
            />
            {/* Move Down */}
            <Button
              variant="tertiary"
              size="S"
              disabled={index === totalFields - 1}
              onClick={() => moveField(index, 1)}
              startIcon={<ChevronDown />}
            />
            {/* Remove */}
            <Button
              variant="danger-light"
              size="S"
              startIcon={<Trash />}
              onClick={() => removeField(index)}
            >
              Delete
            </Button>
        </Flex>
      </Flex>

      <Grid.Root gap={4}>
        <Grid.Item col={6}>
          <TextInput
            label="Label"
            placeholder="e.g. Full Name"
            value={field.label || ''}
            onChange={(e) => updateField(index, { label: e.target.value })}
            required
          />
        </Grid.Item>
        <Grid.Item col={3}>
          <SingleSelect
            label="Type"
            value={field.type}
            onChange={(value) => {
              const updates = { type: value };
              // Reset specific configs when switching types
              if (value === 'repeater' && !field.childFields) {
                updates.childFields = [];
              }
              if (value === 'statement') {
                updates.placeholder = ''; // Clear placeholder to avoid confusion
              }
              updateField(index, updates);
            }}
          >
            {ALL_FIELD_TYPES.map((t) => (
              <SingleSelectOption key={t.value} value={t.value}>{t.label}</SingleSelectOption>
            ))}
          </SingleSelect>
        </Grid.Item>
        <Grid.Item col={3}>
          <SingleSelect
            label="Required"
            value={field.required ? 'true' : 'false'}
            onChange={(value) => updateField(index, { required: value === 'true' })}
          >
            <SingleSelectOption value="true">Yes</SingleSelectOption>
            <SingleSelectOption value="false">No</SingleSelectOption>
          </SingleSelect>
        </Grid.Item>

        {['select', 'multiselect', 'radio'].includes(field.type) && (
          <Grid.Item col={12}>
            <TextInput
              label="Options (comma separated)"
              placeholder="Option 1, Option 2"
              value={field.options?.join(', ') || ''}
              onChange={(e) => updateField(index, { options: e.target.value.split(',').map(o => o.trim()) })}
            />
          </Grid.Item>
        )}

        {field.type === 'statement' ? (
          <Grid.Item col={12}>
            <Textarea
            label="Statement Template"
            name={`fields.${index}.placeholder`}
            value={field.placeholder || ''}
            onChange={(e) => updateField(index, { placeholder: e.target.value })}
            hint="Write your text. Use [field_id] to insert the fields you define below."
            rows={4}
          />
          </Grid.Item>
        ) : (
          ['text', 'email', 'url', 'textarea', 'number'].includes(field.type) && (
            <Grid.Item col={12}>
              <TextInput
                label="Placeholder"
                value={field.placeholder || ''}
                onChange={(e) => updateField(index, { placeholder: e.target.value })}
              />
            </Grid.Item>
          )
        )}
      </Grid.Root>

        {(field.type === 'repeater' || field.type === 'statement') && (
        <Box marginTop={4} padding={4} background="neutral100" hasRadius borderStyle="dashed" borderWidth="1px" borderColor="neutral300">
           <Flex justifyContent="space-between" alignItems="center" marginBottom={3}>
             <Typography variant="delta" fontWeight="bold">
               {field.type === 'statement' ? 'Embedded Fields' : 'Repeater Columns'}
             </Typography>
             <Button 
                variant="secondary" 
                size="S" 
                startIcon={<Plus />}
                onClick={() => {
                  const currentCols = field.childFields || [];
                  const newId = field.type === 'statement' ? `field_${currentCols.length + 1}` : Date.now();                  
                  updateField(index, { 
                    childFields: [...currentCols, { 
                      id: newId, 
                      type: 'text', 
                      label: field.type === 'statement' ? newId : 'New Column' // Use ID as label default for statement ease
                    }] 
                  });
                }}
             >
               Add Field
             </Button>
           </Flex>
           
           {(field.childFields || []).length === 0 ? (
             <Typography variant="pi" textColor="neutral600">
               {field.type === 'statement' 
                 ? "No fields defined. Add fields here, then use their Label/ID in the template above like [field_1]." 
                 : "No columns added yet."}
             </Typography>
           ) : (
             <Flex direction="column" gap={2}>
               {field.childFields.map((col, colIndex) => (
                 <Flex key={colIndex} gap={2} alignItems="flex-end">
                   <Box style={{ flex: 1 }}>
                     <TextInput 
                        label={colIndex === 0 ? (field.type === 'statement' ? "Field ID (used in brackets)" : "Column Label") : undefined}
                        value={col.label} 
                        onChange={(e) => {
                          const newCols = [...field.childFields];
                          newCols[colIndex] = { ...newCols[colIndex], label: e.target.value, id: e.target.value }; // Sync ID for ease
                          updateField(index, { childFields: newCols });
                        }}
                      />
                   </Box>
                   <Box style={{ width: '150px' }}>
                     <SingleSelect 
                        label={colIndex === 0 ? "Type" : undefined}
                        value={col.type} 
                        onChange={(val) => {
                          const newCols = [...field.childFields];
                          newCols[colIndex] = { ...newCols[colIndex], type: val };
                          updateField(index, { childFields: newCols });
                        }}
                      >
                        {/* Use ALL types for Statement, restricted types for Repeater if you want */}
                        {(field.type === 'statement' ? ALL_FIELD_TYPES : REPEATER_COLUMN_TYPES).map(t => (
                           // Filter out containers to prevent infinite recursion complexity
                           !['repeater', 'section', 'statement'].includes(t.value) && 
                           <SingleSelectOption key={t.value} value={t.value}>{t.label}</SingleSelectOption>
                        ))}
                     </SingleSelect>
                   </Box>
                   <Button 
                      variant="tertiary" 
                      startIcon={<Trash />} 
                      onClick={() => {
                        const newCols = [...field.childFields];
                        newCols.splice(colIndex, 1);
                        updateField(index, { childFields: newCols });
                      }}
                   />
                 </Flex>
               ))}
             </Flex>
           )}
        </Box>
      )}
    </Box>
  );
};

// --- Sub-Component: Sortable Section (Custom Collapsible Container) ---
const SortableSection = ({ section, index, updateSection, removeSection }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  
  // Internal state for collapse/expand
  const [expanded, setExpanded] = useState(true);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 100 : 1,
    position: 'relative',
    marginBottom: '24px',
  };

  // Field Management inside Section
  const addFieldToSection = () => {
    const currentFields = section.childFields || [];
    const newField = { id: `field_${Date.now()}`, type: 'text', label: '', required: false };
    updateSection(index, { childFields: [...currentFields, newField] });
  };

  const updateInnerField = (fieldIndex, updates) => {
    const currentFields = [...(section.childFields || [])];
    currentFields[fieldIndex] = { ...currentFields[fieldIndex], ...updates };
    updateSection(index, { childFields: currentFields });
  };

  const removeInnerField = (fieldIndex) => {
    const currentFields = [...(section.childFields || [])];
    currentFields.splice(fieldIndex, 1);
    updateSection(index, { childFields: currentFields });
  };

  const moveInnerField = (fieldIndex, direction) => {
    const currentFields = [...(section.childFields || [])];
    const targetIndex = fieldIndex + direction;
    if (targetIndex >= 0 && targetIndex < currentFields.length) {
       const [movedItem] = currentFields.splice(fieldIndex, 1);
       currentFields.splice(targetIndex, 0, movedItem);
       updateSection(index, { childFields: currentFields });
    }
  };

  return (
    <Box ref={setNodeRef} style={style} background="neutral0" hasRadius shadow="tableShadow" borderColor="neutral150" borderStyle="solid" borderWidth="1px">
      {/* Header / Toggle Area */}
      <Flex 
        padding={4} 
        justifyContent="space-between" 
        alignItems="center" 
        background="neutral100"
        style={{ borderTopLeftRadius: '4px', borderTopRightRadius: '4px', cursor: 'pointer' }}
        onClick={(e) => {
          // Prevent collapse when clicking buttons inside header
          if(e.target.closest('button') || e.target.closest('[role="button"]')) return;
          setExpanded(s => !s);
        }}
      >
         <Flex gap={3} alignItems="center">
            {/* Drag Handle */}
            <Box 
              {...attributes} 
              {...listeners} 
              cursor="move" 
              padding={2} 
              background="neutral200" 
              hasRadius 
              role="button"
              onClick={e => e.stopPropagation()} // Stop propagation to prevent toggle
            >
               <Drag />
            </Box>
            <Typography variant="delta" fontWeight="bold">
               {section.label || 'Untitled Section'}
            </Typography>
         </Flex>
         
         <Flex gap={2}>
            <Button 
               variant="tertiary" 
               startIcon={<Trash />} 
               onClick={(e) => {
                 e.stopPropagation();
                 removeSection(index);
               }}
            >
               Remove
            </Button>
            <Box 
              padding={2} 
              background="neutral200" 
              hasRadius 
              as="button" 
              style={{ border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
            >
                {expanded ? <ChevronUp /> : <ChevronDown />}
            </Box>
         </Flex>
      </Flex>

      {/* Collapsible Content */}
      {expanded && (
        <Box padding={4}>
           <Grid.Root gap={4} paddingBottom={4}>
              <Grid.Item col={6}>
                <TextInput 
                   label="Section Name" 
                   value={section.label} 
                   onChange={(e) => updateSection(index, { label: e.target.value })} 
                   onClick={e => e.stopPropagation()}
                />
              </Grid.Item>
           </Grid.Root>
           
           <Divider />
           
           <Flex justifyContent="space-between" alignItems="center" paddingTop={4} paddingBottom={4}>
             <Typography variant="sigma" textColor="neutral600">Fields inside this section</Typography>
             <Button startIcon={<Plus />} onClick={addFieldToSection}>Add Field</Button>
           </Flex>

           <Flex direction="column" gap={4}>
              {(section.childFields || []).length === 0 && (
                 <Box background="neutral0" padding={4} hasRadius textAlign="center" borderStyle="dashed" borderWidth="1px" borderColor="neutral300">
                    <Typography textColor="neutral500">No fields in this section.</Typography>
                 </Box>
              )}
              {(section.childFields || []).map((field, fIndex) => (
                 <FieldConfig 
                    key={field.id}
                    field={field}
                    index={fIndex}
                    totalFields={section.childFields.length}
                    updateField={updateInnerField}
                    removeField={removeInnerField}
                    moveField={moveInnerField}
                 />
              ))}
           </Flex>
        </Box>
      )}
    </Box>
  );
};

// --- Main Component ---
const FormBuilder = () => {
  const { id } = useParams();
  const push = useNavigate();
  const location = useLocation();
  const { formatMessage } = useIntl();
  const { get, post, put } = useFetchClient();
  const { toggleNotification } = useNotification();

  const [formName, setFormName] = useState('');
  const [sections, setSections] = useState([]); 
  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const templateId = !id ? new URLSearchParams(location.search).get('template') : null;

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Load Form Data
  const loadForm = useCallback(async () => {
    try {
      setIsFetching(true);
      const { data } = await get(`/form-builder/forms/${id}`);
      setFormName(data.name);
      const safeSections = (data.fields || []).map(item => ({
         ...item,
         type: 'section',
         childFields: item.childFields || []
      }));
      setSections(safeSections);
    } catch (err) {
      toggleNotification({ type: 'warning', message: 'Failed to load form.' });
    } finally {
      setIsFetching(false);
    }
  }, [get, id, toggleNotification]);

  useEffect(() => { if (id) loadForm(); }, [id, loadForm]);

  // Load Template Data
  useEffect(() => {
    if (!templateId || id) return;
    let isMounted = true;
    const loadTemplate = async () => {
      try {
        setIsFetching(true);
        const { data } = await get(`/form-builder/templates/${templateId}`);
        if (!isMounted) return;
        setFormName(data?.name || '');
        // Assume template structure is also sections
        const templateSections = Array.isArray(data?.fields) ? data.fields.map(s => ({
            ...s, id: `temp_sec_${Date.now()}_${Math.random()}`
        })) : [];
        setSections(templateSections);
      } catch (err) {
         // handle error
      } finally {
        if (isMounted) setIsFetching(false);
      }
    };
    loadTemplate();
    return () => { isMounted = false; };
  }, [templateId, id, get]);

  // Drag and Drop for Sections
  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setSections((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const addSection = () => {
    const newSection = {
      id: `section_${Date.now()}`,
      type: 'section',
      label: 'New Section',
      childFields: [],
    };
    setSections([...sections, newSection]);
  };

  const updateSection = (index, updates) => {
    const newSections = [...sections];
    newSections[index] = { ...newSections[index], ...updates };
    setSections(newSections);
  };

  const removeSection = (index) => {
    const newSections = [...sections];
    newSections.splice(index, 1);
    setSections(newSections);
  };

  const handleSubmit = async () => {
    if (!formName.trim()) {
      toggleNotification({ type: 'warning', message: 'Form name is required.' });
      return;
    }
    try {
      setIsSaving(true);
      const formData = { name: formName, fields: sections };
      
      if (id) await put(`/form-builder/forms/${id}`, formData);
      else await post('/form-builder/forms', formData);

      toggleNotification({ type: 'success', message: 'Form saved successfully.' });
      push('/plugins/form-builder');
    } catch (err) {
      toggleNotification({ type: 'warning', message: 'Failed to save form.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Layouts.Root>
      <Layouts.Header
        navigationAction={
          <Button variant="tertiary" startIcon={<ArrowLeft />} onClick={() => push('/plugins/form-builder')}>
            Back
          </Button>
        }
        title={id ? 'Edit Form' : 'Create Form'}
        primaryAction={
          <Button startIcon={<Check />} loading={isSaving} onClick={handleSubmit}>
            Save
          </Button>
        }
      />
      <Layouts.Content>
        <Box background="neutral100" paddingTop={6} paddingBottom={10}>
          <Box style={{ maxWidth: '1120px', margin: '0 auto', display: 'grid', gap: '32px' }}>
            
            {/* Header / Name Config */}
            <Box background="neutral0" padding={6} shadow="tableShadow" hasRadius>
              <Typography variant="beta" as="h3">Form Configuration</Typography>
              <Box paddingTop={4}>
                <TextInput
                  label="Form Name"
                  placeholder="e.g. Employee Registration"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                />
              </Box>
            </Box>

            {/* Sections Area */}
            <Box background="neutral0" padding={6} shadow="tableShadow" hasRadius>
              <Flex justifyContent="space-between" alignItems="center" paddingBottom={4}>
                 <Box>
                    <Typography variant="beta" as="h3">Sections</Typography>
                    <Typography variant="pi" textColor="neutral600">The form is divided into sections. Add a section to start adding fields.</Typography>
                 </Box>
                 <Button startIcon={<Plus />} onClick={addSection}>Add Section</Button>
              </Flex>
              
              <Divider />

              {isFetching ? (
                <Flex justifyContent="center" paddingTop={6}><Loader>Loading...</Loader></Flex>
              ) : (
                <Box paddingTop={6}>
                   <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                      <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
                        {sections.map((section, index) => (
                           <SortableSection 
                              key={section.id}
                              section={section}
                              index={index}
                              updateSection={updateSection}
                              removeSection={removeSection}
                           />
                        ))}
                      </SortableContext>
                   </DndContext>

                   {sections.length === 0 && (
                     <EmptyStateLayout 
                        icon={<Plus />} 
                        content="No sections yet." 
                        action={<Button startIcon={<Plus />} onClick={addSection}>Add First Section</Button>} 
                     />
                   )}
                </Box>
              )}
            </Box>

          </Box>
        </Box>
      </Layouts.Content>
    </Layouts.Root>
  );
};

export default FormBuilder;