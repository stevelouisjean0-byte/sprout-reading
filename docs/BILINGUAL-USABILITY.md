# Independent practice in English and Spanish

Use a test account on the actual candidate build. Start with adult walkthroughs. Run child sessions only under an approved, consented protocol. Keep raw observations and aggregate results outside Git. Never collect names, recordings, transcripts or child identifiers with this tool.

## Before observation

Record the build, device, language, accessibility settings and sample plan separately. Use one file per condition. Cover the 18 exercises in the audit plus Echo and Repeated Reading in each language. Spread tasks across sessions. A missing activity stays unobserved and must be recorded as a product gap. Do not enable unfinished languages for families.

Check that each task states the goal, gives replayable directions, models a different item, offers unscored practice and explains help, feedback, completion and the next step. Verify practice never changes a scored answer. Compare scores before and after replaying instructions. Check switching readers and languages, closing and reopening, and interrupted audio. Verify that speech uncertainty alone cannot change a recommendation.

## Observer prompts

Use the reader's selected language. Name the activity using the actual screen label. Do not point or demonstrate. Observe whether the reader starts, uses built-in help as needed, finishes and locates the next action.

- English. “Find [activity] and try it on your own. You can use any help in the app. You can stop whenever you want.”
- Español. “Busca [actividad] e intenta hacerla por tu cuenta. Puedes usar la ayuda de la aplicación. Puedes parar cuando quieras.”

Afterward ask “What did you practice? What would you do next?” or “¿Qué practicaste? ¿Qué harías después?” Log confusion separately from reading accuracy. Review Spanish wording with a fluent educator before pilot use.

## Count one outcome per task start

Count from the invitation, including navigation failures. Use blocked for a technical or accessibility failure that prevents completion, unfinished for all other incomplete attempts, assisted for completion with adult guidance and independent for completion with no adult guidance. Built-in hints and normal accommodations are allowed. A wrong reading answer can still count as independent navigation.

Run these commands from the repository root. Choose a fresh temporary filename each time.

    node tools/sprout-observe.mjs --test
    node tools/sprout-observe.mjs --template > /tmp/sprout-en-es-session.json
    node tools/sprout-observe.mjs /tmp/sprout-en-es-session.json

Enter nonnegative whole counts in the generated file before the last command. Each row reports independent completions divided by all starts. Inspect all blockers even if the rate reaches 95%. Review denominators, representation and the sample plan before drawing conclusions. A tiny sample, a blank row or synthetic tests cannot verify readiness. Track problems by task, language and build, fix them and repeat the affected observations.
