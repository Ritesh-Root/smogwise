import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Text } from '@astryxdesign/core/Text';
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden';
import { VStack } from '@astryxdesign/core/VStack';
import { HOUSEHOLD_OPTIONS, SEVERITY_BADGES } from '../constants.js';
import { severityClass } from '../format.js';

const MEMBER_LABELS = Object.fromEntries(HOUSEHOLD_OPTIONS.map((option) => [option.value, option.label]));

/**
 * Headline tile: current index, what it means, health advice (general and for this household), and pollutant levels.
 * The heading is the index's own category from the Air Quality API (e.g. "Unhealthy air quality for sensitive
 * groups" on the US scale), so it always matches the official wording. `language` is the language of that
 * category and of the advice text, both of which come from the API.
 * @param {{
 *   location: import('../types.js').PlanResult['location'],
 *   air: import('../types.js').Air,
 *   groupAdvice: import('../types.js').GroupAdvice[],
 *   language: string,
 * }} props
 */
export function AirNow({ location, air, groupAdvice, language }) {
  const dominant = air.pollutants.find((p) => p.code === air.dominantPollutant);
  const readings = air.pollutants.filter((p) => p.value !== null);
  const badge = SEVERITY_BADGES[air.severity] ?? SEVERITY_BADGES.at(-1);
  const notes = [
    dominant && `Main pollutant: ${dominant.name}.`,
    !air.index.higherIsWorse && 'On this index 100 is the cleanest air.',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <Card padding={6}>
      <VStack gap={4}>
        <Text type="label" color="secondary">
          {location.label}
        </Text>
        <HStack gap={4} align="center" wrap="wrap">
          <Text type="display-1" as="p" className={`aqi-number ${severityClass(air.severity)}`}>
            <VisuallyHidden>{`${air.index.name}: `}</VisuallyHidden>
            {air.index.aqi}
          </Text>
          <VStack gap={1}>
            <Heading level={2}>
              {air.index.category ? <span lang={language}>{air.index.category}</span> : 'Air quality now'}
            </Heading>
            {notes && <Text type="supporting">{notes}</Text>}
          </VStack>
          <Badge variant={badge} label={air.index.name} />
        </HStack>
        {air.healthAdvice && <Text lang={language}>{air.healthAdvice}</Text>}
        {groupAdvice.length > 0 && (
          <VStack gap={2} lang={language}>
            {groupAdvice.map(({ member, advice }) => (
              <Text key={member}>{`${MEMBER_LABELS[member] ?? member}: ${advice}`}</Text>
            ))}
          </VStack>
        )}
        {readings.length > 0 && (
          <MetadataList title="Pollutant levels" columns="multi" label={{ position: 'top' }}>
            {readings.map((p) => (
              <MetadataListItem key={p.code} label={p.name}>{`${p.value} ${p.units}`}</MetadataListItem>
            ))}
          </MetadataList>
        )}
      </VStack>
    </Card>
  );
}
