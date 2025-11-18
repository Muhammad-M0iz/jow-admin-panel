import React, { useEffect, useRef } from 'react';
import { Routes, Route } from 'react-router-dom';
import HomePage from './HomePage';
import FormBuilder from './FormBuilder';
import FormSubmissions from '../components/FormSubmissions';
import { Box } from '@strapi/design-system';
import { useTheme } from 'styled-components';

const App = () => {
  const theme = useTheme();
  const previousStylesRef = useRef(null);

  useEffect(() => {
    previousStylesRef.current = {
      bodyOverflow: document.body.style.overflow,
      htmlOverflow: document.documentElement.style.overflow,
      bodyBackground: document.body.style.backgroundColor,
      htmlBackground: document.documentElement.style.backgroundColor,
    };

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    return () => {
      const previousStyles = previousStylesRef.current;
      if (!previousStyles) {
        return;
      }

      document.documentElement.style.overflow = previousStyles.htmlOverflow;
      document.body.style.overflow = previousStyles.bodyOverflow;
      document.documentElement.style.backgroundColor = previousStyles.htmlBackground;
      document.body.style.backgroundColor = previousStyles.bodyBackground;
    };
  }, []);

  useEffect(() => {
  const rootStyle = getComputedStyle(document.documentElement);
  const bodyStyle = getComputedStyle(document.body);
  const neutralFromStrapi = rootStyle.getPropertyValue('--strapi-neutral-100').trim();
  const neutralFromLegacy = rootStyle.getPropertyValue('--neutral100').trim();
  const computedBackground = bodyStyle.backgroundColor?.trim();
  const fallbackColor = neutralFromStrapi || neutralFromLegacy || computedBackground || '#f6f6f9';
  const backgroundColor = theme?.colors?.neutral100 || fallbackColor;

    document.documentElement.style.backgroundColor = backgroundColor;
    document.body.style.backgroundColor = backgroundColor;
  }, [theme]);

  return (
    <Box
      background="neutral100"
      minHeight="100vh"
      display="flex"
      flexDirection="column"
      flex="1 1 auto"
      overflow="hidden"
    >
      <Box flex="1 1 auto" height="100%" overflow="auto">
        <Routes>
          <Route path={`/`} element={<HomePage />} />
          <Route path={`/create`} element={<FormBuilder />} />
          <Route path={`/forms/:id`} element={<FormBuilder />} />
          <Route path={`/submissions/:formId`} element={<FormSubmissions />} />
          {/* <Route component={NotFound} /> */}
        </Routes>
      </Box>
    </Box>
  );
};

export default App;