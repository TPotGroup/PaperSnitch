# Form handling

Complete a realistic form with keyboard and autofill. Correct one invalid field and submit again. Keep valid values, associate messages with fields and distinguish submit failure from invalid input. Check repeated submission only when it could cause harm.

Use the layout shift checks for each field. Offer a clear button where starting again is useful. Reserve its space, give it an accessible name and restore input focus after clearing. Respect read-only and disabled states.

Check that password fields start masked and have a Show or Hide control. Switching visibility must preserve the value and must not submit the form.

Search fields need a magnifying glass, a label and a clear button. Type rapidly and count searches. Update text immediately and debounce or throttle the search. Clear the query immediately. Check that an older search cannot restore stale results after clearing or leaving the view.
