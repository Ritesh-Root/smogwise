# Problem statement alignment

> Create a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban
> air pollution. The application should suggest low-emission daily routines, indoor air quality hacks, and
> sustainable alternatives tailored to their location and lifestyle, while clearly explaining the direct
> impact of their choices.

| Requirement | How SmogWise meets it | Evidence |
| --- | --- | --- |
| GenAI-powered assistant | Gemini 3.8 Flash on Vertex AI writes the plan as schema-constrained JSON and answers follow-up questions in a chat | `src/services/assistant.js`, `src/plan.js`, `web/components/Chat.jsx` |
| Families and communities | A household profile (children, older adults, asthma, pregnancy, outdoor work); official health advice for each group present; English or Hindi; "copy plan to share" for family and community group chats | `src/context.js`, `web/format.js` |
| Severe winter smog | Live readings and a 24-hour forecast on the local index (India's CPCB, US EPA, else Google's Universal AQI); severity on one 0 to 5 scale with the index's own wording; urgent alerts when the air is bad | `src/services/airQuality.js`, `src/engine/impact.js` |
| Low-emission daily routines | A time-ordered routine that starts from the current local time and moves outdoor activity to the cleanest daytime hour of the forecast | `src/prompt.js`, `src/engine/impact.js` (`outdoorWindows`) |
| Indoor air quality hacks | Tips matched to cooking fuel, heating and purifier, each with a cost in the local currency and its effect | `src/plan.js`, `web/components/PlanView.jsx` |
| Sustainable alternatives | Swaps for current habits, led by a cleaner commute with its exact saving | `src/engine/impact.js` (`commuteImpact`) |
| Tailored to location | Typed place or browser location; local index; the place's own time zone for daytime hours and clock times; costs in local currency | `src/services/{geocode,timeZone}.js`, `src/context.js` |
| Tailored to lifestyle | Commute mode and distance, cooking fuel, heating, purifier and free-text notes shape every section | `src/validation.js`, `src/prompt.js` |
| Clearly explains the direct impact | A deterministic engine computes weekly CO2 and PM2.5 for the commute, what each cleaner mode saves (weekly and yearly), and how much cleaner the best hour is. The model must quote these numbers, and each routine item, tip and swap states its impact | `src/engine/impact.js`, `web/components/ImpactView.jsx` |

## Example (live, 21 Nov 2026)

A Delhi household (Anand Vihar; children and asthma; 100 km a week alone in a petrol car):

- Air: NAQI (India) 329, "Very poor air quality"; times shown in India Standard Time, the place's own zone.
- Impact: the commute emits 17 kg of CO2 and 1 g of PM2.5 a week; the metro would save 14 kg a week (728 kg a
  year, 82% less).
- Plan: a 5-step routine, 3 indoor hacks with costs in the local currency, 3 swaps and 2 urgent alerts, in English or Hindi.

## Why the numbers can be trusted

The model explains, the code calculates. Gemini receives the server's facts as its only source of truth, is
told to quote the numbers exactly, and its JSON is validated again on the server before it reaches the page.
The impact figures on the page always come from the engine, not from the model.
