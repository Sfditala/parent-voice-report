// ============================================================
//  ⚙️ CONFIG: the only node you need to edit
// ============================================================
return [{
  json: {
    teacher: 'مس رنا',
    class_name: 'الصف الرابع',
    school: 'مدرسة الأمل',
    subjects: { math: 'الرياضيات', arabic: 'العربي', english: 'الإنجليزي', science: 'العلوم' },

    // Students sheet (tab name as shown at the bottom of the sheet)
    sheet_id: 'YOUR_GOOGLE_SHEET_ID',
    sheet_tab: 'Untitled',

    // Demo: while this is set, EVERY voice note goes to this chat (yours), not to the parents.
    // Leave it empty ('') to send to each row's chat_id.
    demo_chat_id: 'YOUR_TELEGRAM_CHAT_ID',

    // Limits, checked in code
    max_words: 55,
    max_seconds: 35,

    // ElevenLabs voice ID. Free plan: built-in voices only (Sarah below).
    // Paid plan: a Levantine Voice Library voice, e.g. Haneen 'iIIMrkfGuAyFOZsShpgf',
    // Lina (Jordanian) '6ZvbKYJmZfL6zVBzLwpV', Mimi (Lebanese) 'NQyF5U0t336unYhQXcuv'
    voice_id: 'EXAVITQu4vr4xnSDxMaL',
    voice_model: 'eleven_multilingual_v2',
  },
}];
