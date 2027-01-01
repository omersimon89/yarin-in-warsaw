# חיבור טבלת שיאים משותפת

בלי החיבור הזה המשחק שומר שיאים רק במכשיר. כדי שכל החברים יראו טבלה אחת:

1. פותחים פרויקט חינמי ב־https://supabase.com (נדרש חשבון של מבוגר).
2. במסך SQL Editor מריצים:

```sql
create table scores (
  id bigint generated always as identity primary key,
  nick text not null check (char_length(nick) between 1 and 12),
  score int not null check (score between 1 and 5000000),
  dist int not null check (dist between 0 and 500000),
  created_at timestamptz not null default now()
);
alter table scores enable row level security;
create policy "read" on scores for select to anon using (true);
create policy "add" on scores for insert to anon with check (true);
grant select, insert on scores to anon;
```

3. מעתיקים מהגדרות ה־API את כתובת הפרויקט ואת המפתח הציבורי (`anon`) לקובץ `config.js`. לא מעתיקים לשם את מפתח ה־`service_role`.

הניקוד נשלח מהדפדפן, ולכן מי שמבין בתכנות יכול לשלוח ניקוד מזויף. כדאי להשתמש בכינוי ולא בשם מלא, כי הטבלה גלויה לכל מי שיש לו את הקישור.
