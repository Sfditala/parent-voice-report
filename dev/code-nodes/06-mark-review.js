// Not sent: the teacher reads the reason in the sheet, fixes the note or the script, and marks it «جاهز» again.
return $input.all().map(({ json: s }) => ({ json: { student: s.student, status: 'يحتاج مراجعة', sent_at: '',
  script: s.script, seconds: s.seconds ?? '', characters: s.characters ?? '', check: s.problems } }));
