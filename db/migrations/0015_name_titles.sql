-- 0015_name_titles.sql
-- Name lookups ignore titles at the start of a name, on both sides:
-- "Aiah Canchila" finds "Ptra. Aiah Canchila", and "Dr. Ana Cruz" finds "Ana Cruz".
-- Only leading titles drop; a name made only of titles keeps them.
-- Mirrors NAME_TITLES / nameTokens in lib/invitations.ts. Everything else in
-- 0014 (exact after tidying, middle names may be left out) is unchanged.

begin;

-- A normalized name's words, without generational suffixes or leading titles.
create or replace function app.name_tokens(n text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  with words as (
    select t, i
    from unnest(string_to_array(n, ' ')) with ordinality as u(t, i)
    where t <> '' and t not in ('jr', 'sr', 'ii', 'iii', 'iv')
  ),
  name_start as (
    select min(i) as i
    from words
    where t not in (
      'mr', 'mrs', 'ms', 'miss', 'mx', 'dr', 'dra', 'atty', 'engr', 'arch', 'prof', 'hon',
      'rev', 'fr', 'ptr', 'ptra', 'pastor', 'ps', 'bishop', 'sir', 'madam', 'maam'
    )
  )
  select coalesce(array_agg(w.t order by w.i), '{}')
  from words w, name_start s
  where s.i is null or w.i >= s.i
$$;

commit;

notify pgrst, 'reload schema';
