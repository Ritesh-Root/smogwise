import { Button } from '@astryxdesign/core/Button';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { CheckboxList, CheckboxListItem } from '@astryxdesign/core/CheckboxList';
import { HStack } from '@astryxdesign/core/HStack';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList';
import { Selector } from '@astryxdesign/core/Selector';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import {
  COMMUTE_OPTIONS,
  COOKING_OPTIONS,
  HEATING_OPTIONS,
  HOUSEHOLD_OPTIONS,
  LANGUAGE_OPTIONS,
  LIMITS,
} from '../constants.js';

/**
 * The groups of fields in the household form. Each group gets the profile and an `update(key)` factory
 * that returns the change handler for one field, so the groups stay free of form state.
 * @typedef {{
 *   profile: import('../types.js').Profile,
 *   update: (key: keyof import('../types.js').Profile) => (value: unknown) => void,
 * }} GroupProps
 */

const fieldError = (message) => (message ? { type: 'error', message } : undefined);

/** A language's name, with its own-script part marked so screen readers pronounce it correctly. */
const languageLabel = ({ value, nativeName, englishName }) =>
  value === 'en' ? (
    englishName
  ) : (
    <>
      <span lang={value}>{nativeName}</span> ({englishName})
    </>
  );

/**
 * Where the household lives: a typed place, or the browser's location.
 * @param {{place: ReturnType<typeof import('../hooks/usePlace.js').usePlace>}} props
 */
export function PlaceFields({ place }) {
  return (
    <>
      <TextInput
        label="City or neighbourhood"
        description="We use this to look up the air where you live."
        htmlName="place"
        value={place.text}
        onChange={place.onChange}
        onBlur={place.onBlur}
        isRequired
        maxLength={LIMITS.placeQueryMax}
        autoComplete="address-level2"
        placeholder="e.g. Anand Vihar, Delhi"
        status={fieldError(place.error)}
      />
      <HStack>
        <Button label="Use my location" variant="secondary" onClick={place.locate} isLoading={place.isLocating} />
      </HStack>
    </>
  );
}

/**
 * Who lives in the home, so advice protects the most sensitive people first.
 * @param {GroupProps} props
 */
export function HouseholdField({ profile, update }) {
  return (
    <CheckboxList
      label="Who lives with you"
      description="Tick all that apply. We prioritise protection for the most sensitive people."
      value={profile.household}
      onChange={update('household')}
      density="compact"
      isOptional
    >
      {HOUSEHOLD_OPTIONS.map((option) => (
        <CheckboxListItem key={option.value} value={option.value} label={option.label} />
      ))}
    </CheckboxList>
  );
}

/**
 * How the household travels. A number field keeps text it rejects (such as 1.5 days) on screen with its own
 * message while still holding its last valid number; `onEntryError` reports those rejections to the form.
 * @param {GroupProps & {onEntryError: (key: 'commuteKm' | 'commuteDays') => (error: unknown) => void}} props
 */
export function CommuteFields({ profile, update, onEntryError }) {
  return (
    <>
      <Selector
        label="Main way you travel"
        htmlName="commuteMode"
        options={COMMUTE_OPTIONS}
        value={profile.commuteMode}
        onChange={update('commuteMode')}
      />
      <HStack gap={4} wrap="wrap">
        <NumberInput
          label="Distance per day (km, both ways)"
          value={profile.commuteKm}
          onChange={update('commuteKm')}
          onEntryErrorChange={onEntryError('commuteKm')}
          min={0}
          max={LIMITS.commuteKmMax}
          step={1}
          htmlName="commuteKm"
          isRequired
        />
        <NumberInput
          label="Days per week"
          value={profile.commuteDays}
          onChange={update('commuteDays')}
          onEntryErrorChange={onEntryError('commuteDays')}
          min={0}
          max={LIMITS.commuteDaysMax}
          step={1}
          isIntegerOnly
          htmlName="commuteDays"
          isRequired
        />
      </HStack>
    </>
  );
}

/**
 * The sources of indoor air pollution and protection: cooking fuel, winter heating and a purifier.
 * @param {GroupProps} props
 */
export function HomeFields({ profile, update }) {
  return (
    <>
      <Selector
        label="Cooking fuel"
        htmlName="cookingFuel"
        options={COOKING_OPTIONS}
        value={profile.cookingFuel}
        onChange={update('cookingFuel')}
      />
      <RadioList label="Winter heating" htmlName="heating" value={profile.heating} onChange={update('heating')}>
        {HEATING_OPTIONS.map((option) => (
          <RadioListItem key={option.value} value={option.value} label={option.label} />
        ))}
      </RadioList>
      <CheckboxInput
        label="We own an air purifier"
        htmlName="hasPurifier"
        value={profile.hasPurifier}
        onChange={update('hasPurifier')}
      />
    </>
  );
}

/**
 * The plan's language and anything else the household wants the assistant to know.
 * @param {GroupProps} props
 */
export function PreferenceFields({ profile, update }) {
  return (
    <>
      <RadioList
        label="Plan language"
        htmlName="language"
        orientation="horizontal"
        value={profile.language}
        onChange={update('language')}
      >
        {LANGUAGE_OPTIONS.map((option) => (
          <RadioListItem key={option.value} value={option.value} label={languageLabel(option)} />
        ))}
      </RadioList>
      <TextArea
        label="Anything else?"
        description='Optional, for example "morning school run at 7:30".'
        htmlName="notes"
        rows={2}
        maxLength={LIMITS.notesMax}
        value={profile.notes}
        onChange={update('notes')}
        isOptional
      />
    </>
  );
}
