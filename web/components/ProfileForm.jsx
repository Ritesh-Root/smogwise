import { Button } from '@astryxdesign/core/Button';
import { FormLayout } from '@astryxdesign/core/FormLayout';
import { HStack } from '@astryxdesign/core/HStack';
import { useEffect, useRef, useState } from 'react';
import { CommuteFields, HomeFields, HouseholdField, PlaceFields, PreferenceFields } from './ProfileFields.jsx';

/**
 * Household form. A field is checked when the user leaves it or submits, its error clears as they edit,
 * and after a failed submit focus moves to the first invalid field once the errors are on screen.
 * A number field that is holding text it rejected (such as 1.5 days) is reported to `onSubmit`, so the
 * plan is not built from the last valid number the user can no longer see.
 * @param {{
 *   place: ReturnType<typeof import('../hooks/usePlace.js').usePlace>,
 *   profile: import('../types.js').Profile,
 *   onProfileChange: (profile: import('../types.js').Profile) => void,
 *   onSubmit: (form: {hasEntryErrors: boolean}) => void,
 *   isSubmitting: boolean,
 *   failedSubmits: number,
 * }} props
 */
export function ProfileForm({ place, profile, onProfileChange, onSubmit, isSubmitting, failedSubmits }) {
  const formRef = useRef(null);
  const [rejectedEntries, setRejectedEntries] = useState({ commuteKm: false, commuteDays: false });
  const update = (key) => (value) => onProfileChange({ ...profile, [key]: value });
  const trackEntryError = (key) => (entryError) =>
    setRejectedEntries((current) => ({ ...current, [key]: entryError !== null }));

  useEffect(() => {
    if (failedSubmits > 0) formRef.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [failedSubmits]);

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({ hasEntryErrors: Object.values(rejectedEntries).some(Boolean) });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate aria-labelledby="form-title" name="household">
      <FormLayout>
        <PlaceFields place={place} />
        <HouseholdField profile={profile} update={update} />
        <CommuteFields profile={profile} update={update} onEntryError={trackEntryError} />
        <HomeFields profile={profile} update={update} />
        <PreferenceFields profile={profile} update={update} />
        <HStack>
          <Button label="Get my clean-air plan" type="submit" variant="primary" size="lg" isLoading={isSubmitting} />
        </HStack>
      </FormLayout>
    </form>
  );
}
