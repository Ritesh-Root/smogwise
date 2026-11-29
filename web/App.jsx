import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { useState } from 'react';
import { LazyResults, SiteFooter, SiteHeader } from './components/Layout.jsx';
import { ProfileForm } from './components/ProfileForm.jsx';
import { DEFAULT_PROFILE, PAGE_MAX_WIDTH } from './constants.js';
import { usePlace } from './hooks/usePlace.js';
import { usePlan } from './hooks/usePlan.js';

/**
 * The whole page: the household form, a polite status line for progress, failures as alerts, and the plan.
 * State lives in two hooks: `usePlace` (the place field and its lookup) and `usePlan` (building the plan).
 */
export function App() {
  const [status, setStatus] = useState('');
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [failedSubmits, setFailedSubmits] = useState(0);
  const place = usePlace(setStatus);
  const plan = usePlan({ resolvePlace: place.resolve, profile, announce: setStatus });

  /**
   * Build the plan only when every field is valid: the place, and both number fields, which keep text
   * they reject (such as 1.5 days) on screen while still holding their last valid number.
   * @param {{hasEntryErrors: boolean}} form
   */
  function handleSubmit({ hasEntryErrors }) {
    const placeError = place.validate();
    if (placeError || hasEntryErrors) {
      setFailedSubmits((count) => count + 1);
      return;
    }
    plan.build();
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <VStack className="page" gap={6} paddingBlock={6} paddingInline={4} maxWidth={PAGE_MAX_WIDTH}>
        <SiteHeader />
        <VStack as="main" id="main" gap={5}>
          <Card padding={6}>
            <VStack gap={4}>
              <Heading level={2} id="form-title">
                Tell us about your household
              </Heading>
              <ProfileForm
                place={place}
                profile={profile}
                onProfileChange={setProfile}
                onSubmit={handleSubmit}
                isSubmitting={plan.isPlanning}
                failedSubmits={failedSubmits}
              />
            </VStack>
          </Card>
          <HStack gap={3} align="center" role="status" aria-live="polite">
            {plan.isPlanning && <Spinner size="sm" />}
            <Text>{status}</Text>
          </HStack>
          {plan.failure && <Banner role="alert" status="error" title={plan.failure} />}
          {plan.result && (
            <LazyResults planId={plan.id} result={plan.result} planRequest={plan.planRequest} announce={setStatus} />
          )}
        </VStack>
        <SiteFooter />
      </VStack>
    </>
  );
}
