# Lorenzo Stack • Product audit and release checklist

20 December 2026 | Unpublished candidate 7d | Compared with the 7c branch snapshot, starting at 1633138e.

## What matters most

The fastest daily route should be to open Home and record something in one tap. Timeline answers what comes next. Nutrition is where a meal can be corrected before it counts. Settings should be needed only when defaults or device permissions change.

First protect records and make the next action obvious. Then expose the source of numbers, simplify crowded screens and verify delivery. A smaller interface is only an improvement if people can still tell what happened, how to undo it and whether it saved.

**Changed** means implemented in this branch. **Checked** identifies existing behaviour verified in code or tests. **Next** is a remaining improvement or acceptance test. A browser check here refers to local Chromium with simulated touch. No production release is part of this audit.

## Product comparisons

| Reference | Useful interaction | Application here |
| --- | --- | --- |
| [Oura Today](https://support.ouraring.com/hc/en-us/articles/360058599753-How-to-Use-the-Oura-App) | A daily summary with detail behind it | Show both the recorded amount and next water time on Home. Keep full charts in Analytics. |
| [Apple Calendar](https://support.apple.com/en-ie/guide/iphone/iph811670c81/ios) and [Apple Health](https://support.apple.com/en-asia/guide/iphone/iphfd1054569/ios) | Day navigation and explicit recording states | Group related events, give earlier entries a count and separate review, skip and completion. |
| [Waterllama](https://waterllama.com/) | Quick drink logging | Place common amounts on the first screen and give the custom action a plain label. |
| [MacroFactor](https://help.macrofactorapp.com/en/articles/41-quick-add-calories-and-macros-to-your-food-log) and [customer reviews](https://apps.apple.com/nl/app/macrofactor-macro-tracker/id1553503471?platform=iphone&see-all=reviews) | Fast entry and ingredient editing | Preserve a draft across tabs, keep favourites reliable, update portions locally. |
| [Cronometer Daily Report](https://support.cronometer.com/hc/en-us/articles/32689033683220-Mobile-Daily-Report) | Inspect the foods behind a nutrient total | Expand any nutrient to see the largest recorded ingredient contributions. |
| [PackPoint](https://www.packpnt.com/) | A packing list based on today's context | Put today's contents ahead of dimensions. Hide an empty checklist. |

These are design references. The ranking of fixes reflects the consequences of errors in this app. No comparative conversion or satisfaction statistics were available for this review.

## Priority 1 • Records and controls

| # | State | Finding, change and acceptance check |
| --- | --- | --- |
| 01 | Changed | A second tap on Nutrition could reset an open entry. Keep the editor mounted. Type a meal, retap the navigation item and check the text. |
| 02 | Changed | Looking at Timeline while writing a meal could clear work. Returning to Nutrition now resumes the editor. Verified with a description and first-use code. |
| 03 | Changed | A meal opened from Timeline could replace another entry. Resume the open entry first or explain why another edit must wait. |
| 04 | Changed | Removing an attachment cleared the code. Preserve it across composer edits, including slot and image changes. Never add it to the saved recipe. |
| 05 | Changed | A write in another browser tab could reload an editor. Defer that reload while busy and expose the conflict. |
| 06 | Changed | A stale browser tab could overwrite another tab's changes. Compare the stored snapshot before saving. A conflicting tab can export its copy or explicitly load the latest records. |
| 07 | Changed | A quota failure could look like success. Keep a persistent storage warning and mark subsequent messages as temporary. Simulated a failed write and successfully retried a 250 ml entry. |
| 08 | Changed | Unsaved changes could schedule reminders. Gate phone sync on a successful local save and conflict status. |
| 09 | Changed | Reset described only check marks. It also clears recorded doses, times and skips. Name those consequences and ask for confirmation. |
| 10 | Changed | A mistaken reset could lose the day. Restore the previous supplement log with Undo. Tested restoration of recorded times. |
| 11 | Changed | Timeline and Home offered inconsistent recovery. Expose Undo on daily dose changes and the meal toggle. |
| 12 | Checked | D3 and K2 need to stay linked through both recording and undo. A combined check and reversal passed. |
| 13 | Next | Two tabs writing at precisely the same instant could race. The snapshot comparison protects sequential stale writes. Test simultaneous writes and evaluate a transactional store before changing persistence. |
| 14 | Next | A reload, process termination or day rollover can end an unsaved draft. A future recovery draft should have a date, explicit discard action and expiry. Keep codes and photos out of automatic recovery. |

## Priority 2 • Home, schedule and routine

| # | State | Finding, change and acceptance check |
| --- | --- | --- |
| 15 | Changed | “Other” could mean a different beverage or a different amount. “Custom” now opens the drink editor beside 150, 250 and 500 ml. |
| 16 | Changed | The upcoming water amount was separated from logging. Show time and amount immediately above quick actions. Tap the row to open Water in Timeline. |
| 17 | Changed | Repeating the next drink lower on Home took space. Use that line for logged food moisture and other drinks. |
| 18 | Changed | Multiple names described editing today's routine. Use “Edit routine” on Home and the day controls. |
| 19 | Changed | A persistent holiday mode could resemble an ordinary daily choice. Clarify that vacation persists and choosing a daily plan ends it. |
| 20 | Changed | Finding a meal meant scanning doses and drinks. Added Meals beside All, Doses and Water. The selected segment has a distinct fill and pressed state. |
| 21 | Changed | No direct food entry point in Timeline. Meals now shows the logged count and Add or Resume. It also links to the full diary. |
| 22 | Changed | Ingredient details were hard to distinguish from meal slots. Show the recipe name when different from the slot name. Permit long names to wrap. |
| 23 | Changed | Earlier groups hid the volume of activity. Count entries including individual supplement rows within a time group. |
| 24 | Changed | The final old event could remain beneath the upcoming heading indefinitely. Show the end-of-day state once all entries are past the recent window. Verified at 23:30. |
| 25 | Changed | A live countdown and a stale cutoff could disagree. Recalculate the 15-minute recent window and keep ongoing periods visible. |
| 26 | Changed | Minute updates could jump the list. Restore the position of a still-visible time group after refreshing. |
| 27 | Changed | No pending action can also mean skipped or under review. Only apply finished styling to a group with recorded events. |
| 28 | Changed | The narrowest screens had insufficient room for five actions across the top. Shortened Doses, removed the small clock icon at narrow widths and kept a labelled Now button. |
| 29 | Checked | Scenario, optional evening dose and Sunday timing must work together. Seven scenarios and 28 combinations passed the existing schedule tests. |
| 30 | Checked | Delaying breakfast, gym and bedtime must preserve logs and locked times. Adaptive tests exercised 1,435 plans plus overnight, timezone and repeat-calculation checks. |
| 31 | Next | Test very long activity descriptions and increased iOS text size while a training period crosses midnight. If labels collide, allow the time and status to stack. |

## Priority 3 • Nutrition and analysis

| # | State | Finding, change and acceptance check |
| --- | --- | --- |
| 32 | Changed | A visible live menu-search switch implied an available service. Removed that control and explained limited menu coverage. The composer still accepts the restaurant, country, dish and portion. |
| 33 | Changed | The first-use code had little context. Clarified pairing and offline saved meals. No new account or billing flow. |
| 34 | Changed | Diary favourite buttons could resolve against a different list or an uninitialised library. Read the favourite directly and return to Diary. A renamed saved breakfast reopened correctly without first opening Saved. |
| 35 | Changed | Recent meal order relied on insertion order. Read historical day keys newest first so editing or importing an older date need not make it the newest day. |
| 36 | Changed | The higher estimate could hide the usual estimate. Show both when rounding produces two distinct calorie figures. Keep the existing portion assumptions expandable. |
| 37 | Checked | A high estimate uses an assumed portion range. It is a sensitivity calculation, not a measured percentile of real meals. Fixed label and menu quantities are excluded from automatic portion inflation. |
| 38 | Changed | Missing macros could leave an unexplained asterisk when calories were complete. Show the partial-data key if calories or any displayed macro is incomplete. Preserve zero and unknown separately. |
| 39 | Changed | Nutrient percentages alone cannot explain what supplied the nutrient. Rank up to three positive ingredient contributions using the logged portions and the same nutrient key. Expanding protein showed mozzarella, milk and tortilla in the test breakfast. |
| 40 | Changed | A default disclosure glyph appeared as a stray mark beneath the nutrient bars. Remove the redundant glyph and retain the row affordance. |
| 41 | Changed | Long meal names and high estimate captions can crowd quantities. Allow names to wrap and align the estimate caption to the right. |
| 42 | Checked | Changing breakfast milk to 300 ml produced 270 ml estimated moisture in the fixture. The serving volume was not counted again. |
| 43 | Checked | Saved foods, extra snacks, plan changes, custom labels and past-day browsing were exercised locally. An offline reload retained three records and accepted a fourth. |
| 44 | Checked | Intercepted text, image and combined meal requests locally. Forced rate-limit errors and cancelled a waiting request. The correct input types were sent to the stub and the draft survived. No inference quality claim follows from this test. |
| 45 | Checked | The model client addresses the Cloudflare worker. The 7d changes did not add a Netlify inference route. No live provider request was needed to test interface recovery. |
| 46 | Next | With a live test allowance, compare a weighed meal, Japanese package and named restaurant item against their labels. Test text, photo and combined entry and record portion error separately from database error. |
| 47 | Next | For a restaurant without an official match, inspect whether the estimate calls out portion, cooking oil and sauces. Require a clickable, matching official source before giving a result verified status. |
| 48 | Next | Test a real iPhone camera image, HEIC orientation, reflective barcode and bilingual nutrition label. Record a manual fallback when scanning fails. |
| 49 | Next | A legacy meal with only moisture can make its nutrient coverage incomplete. Test mixed older and new records before considering a dedicated “missing ingredients” action. |

## Priority 4 • Carry, charts, history and settings

| # | State | Finding, change and acceptance check |
| --- | --- | --- |
| 50 | Changed | Container dimensions competed with the contents. Moved settings below the compartments and optional checklist. |
| 51 | Changed | The model used too much phone height. Reduced the responsive canvas height so more of the labelled compartments appear before scrolling. Tested Cutaway, Top, Side and Exploded. |
| 52 | Changed | Empty carry plans now explicitly say “Nothing to pack.” Keep permanent compartment identities and the existing hidden empty checklist. |
| 53 | Checked | Fit remains theoretical. Compare actual capsules with the physical case before treating clearance or assumed tyrosine size as tested. |
| 54 | Changed | An empty exposure graph could look like measured zero. Explain dose selection or missing modelled doses. Profiles remains available. |
| 55 | Changed | Hiding every series left recovery inside a closed filter. Added a direct Show all supplements button and verified it restored a visible graph. |
| 56 | Changed | Forecast labels now explain logged and upcoming markers and excluded doses. Test a skipped second caffeine dose alongside a routine comparison. |
| 57 | Changed | Hydration labels distinguish logged water, planned water, food and milk, and gym water. Verify planned and actual quantities after editing a meal. |
| 58 | Changed | History's Today control was small. Gave it a 44 px minimum target and widened the week inside narrow layouts. At 320 px seven columns still constrain individual widths. |
| 59 | Changed | A failed reminder sync could be followed by a misleading test status. Check sync state again before requesting a test. Expose offline status and resync when the connection returns. |
| 60 | Changed | Keyboard spacing applied to inputs alone on short touch screens. Apply the same behaviour to focused text areas. |
| 61 | Changed | The manifest referenced older icon versions. Align 192 and 512 px icons, entry page, module imports and offline cache at 7d. Preserve the existing local data key. |
| 62 | Checked | Offline module fetch tests passed. Reminder tests covered grouped completions, skips, timezone rollover, concurrent updates and duplicate suppression. |
| 63 | Next | Use the installed iPhone app to test permission denied, reconnect, delayed pushes, locked-screen delivery and a completion made while offline. Previous synced reminders may still arrive until reconnect. |
| 64 | Next | Check the actual publisher badge, safe area, keyboard and bottom bar in Safari and standalone mode. Local hosting lacks the injected production badge. |
| 65 | Next | Test VoiceOver order, large type, Reduce Motion and rotation on hardware. In particular, confirm Now and Undo retain focus after list updates. |
| 66 | Next | Compare a populated export and restored copy in a disposable browser profile, including old meals, custom labels and settings. Never overwrite the primary phone store during this check. |

## Release sequence

1. Keep the candidate on the isolated branch. Preserve the original source revision and current production deployment.
2. Before publishing, check available hosting allowance and reconcile any newer production edits. Run the seven Node suites from the supplement-stack directory. Inspect Home, Timeline, Carry, Nutrition, Kinetics, Hydration, History and Settings again with a populated day.
3. Review the outstanding device and provider checks above. Confirm the same-domain installed app receives the new asset set without clearing local records. A private working copy cannot prove the production service-worker transition.
4. Publish once to the existing project only after the user requests it. Verify the production build identifier and one full logging, editing, undo and offline cycle. If a critical regression appears, restore the previous deployment and preserve the local record store.

### Verification boundaries

The visual sweep used 320, 375 and 1,000 CSS pixels. The nutrition flow also used 393, 430 and 970 pixels. The test clock and meal fixtures represent sample records. The sweep found no uncaught page exceptions or horizontal page overflow in the final tested routes. A local test does not establish camera accuracy, clinical validity, installed Safari behaviour, actual push delivery or server credit availability.
