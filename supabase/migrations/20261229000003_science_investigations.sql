-- All 2.1 keys remain valid. Old clients ignore difficulty rows for unknown IDs.
alter table public.science_variants
  drop constraint if exists science_variants_form_check,
  add constraint science_variants_form_check
    check (form in ('guide','apply','scene','recall','evidence','reason'));
