import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { List, ListItem } from '@astryxdesign/core/List';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { STAT_MIN_WIDTH } from '../constants.js';
import { formatHour } from '../format.js';

function Stat({ heading, value, note }) {
  return (
    <Card padding={4}>
      <VStack gap={1}>
        <Text type="label" color="secondary">
          {heading}
        </Text>
        <Text type="display-3" as="p">
          {value}
        </Text>
        <Text type="supporting">{note}</Text>
      </VStack>
    </Card>
  );
}

/** What a switch saves each week: CO2 always, and fine particles when the switch cuts them too. */
const savings = (a) => {
  const particles = a.pm25SavedGWeek > 0 ? `, and ${a.pm25SavedGWeek} g less PM2.5 a week` : '';
  return `Saves ${a.co2SavedKgWeek} kg CO2 a week, ${a.co2SavedKgYear} kg a year${particles}`;
};

/**
 * Why no switch is suggested. Walking or cycling has nothing cleaner to switch to; any other mode always
 * has, so an empty list there means no travel this week or trips too short for a saving to show.
 * @param {import('../types.js').CommuteImpact} commute
 */
function noSwitchMessage({ mode, weeklyKm }) {
  if (weeklyKm === 0) return 'No commute this week, so there are no travel emissions to cut.';
  if (mode === 'walk_cycle') return 'Walking and cycling are already the cleanest ways to travel.';
  return 'Your trips are short, so switching would save less than 0.1 kg of CO2 a week.';
}

/**
 * The cleanest daytime hour compared with the dirtiest. When the forecast is flat there is nothing to compare.
 * @param {import('../types.js').OutdoorImpact} outdoor
 * @param {string | null} [timeZone]
 */
function outdoorStat({ best, worst, reductionPercent }, timeZone) {
  if (reductionPercent === 0) {
    return { value: 'About the same all day', note: `AQI ${best.aqi} through the daytime hours` };
  }
  return {
    value: `${reductionPercent}% cleaner`,
    note:
      `at ${formatHour(best.time, timeZone)} (AQI ${best.aqi}) ` +
      `than at ${formatHour(worst.time, timeZone)} (AQI ${worst.aqi})`,
  };
}

/**
 * The numbers behind the advice. All figures come from the server's deterministic impact engine.
 * @param {import('../types.js').Impact & {timeZone?: string | null}} props
 */
export function ImpactView({ commute, outdoor, timeZone }) {
  return (
    <Card padding={6}>
      <VStack gap={5}>
        <Heading level={2}>The impact of your choices</Heading>
        <Grid columns={{ minWidth: STAT_MIN_WIDTH }} gap={4}>
          <Stat
            heading="Your commute emits"
            value={`${commute.co2KgWeek} kg CO2`}
            note={`each week, over ${commute.weeklyKm} km ${commute.trip}`}
          />
          <Stat
            heading="Exhaust fine particles"
            value={`${commute.pm25GWeek} g PM2.5`}
            note="each week, from the same trips"
          />
          {outdoor && <Stat heading="Cleanest daytime hour" {...outdoorStat(outdoor, timeZone)} />}
        </Grid>
        {commute.alternatives.length > 0 ? (
          <VStack gap={2}>
            <Heading level={3}>What switching would save</Heading>
            <List hasDividers aria-label="Emissions saved by switching how you travel">
              {commute.alternatives.map((a) => (
                <ListItem
                  key={a.mode}
                  label={<Text>{a.label}</Text>}
                  description={<Text type="supporting">{savings(a)}</Text>}
                  endContent={<Text type="label">{`${a.co2SavedPercent}% less CO2`}</Text>}
                />
              ))}
            </List>
          </VStack>
        ) : (
          <Text>{noSwitchMessage(commute)}</Text>
        )}
        <Text type="supporting">
          Travel figures are estimates from typical per-kilometre emission factors, for comparing options.
        </Text>
      </VStack>
    </Card>
  );
}
