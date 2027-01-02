-- These are diagnostic queries against the local study database only.
-- A reader provides guidance. The entry names the proposed starting tool.
-- Keep cards with an absent creator separate from actionable routes.
select reader, id, owner, selected, verdict
from vocab
where id in ('animal/wolf','animal','effect','airplane','z-layering')
order by reader,id;

-- The same labels can appear through multiple tools. Inspect both selectors.
select f.name, f.path, e.value as choice
from field f, json_each(f.bounds,'$.enum') e
where e.value = 'animal';

-- Shortlist possible result fields for review, with one direct assertion each.
select name, field, min(file || '#L' || line) as example
from supported_key join assertion using(name,field)
where field <> 'ok' and substr(field,1,1) <> '_'
group by name,field order by name,field;

-- Keep negative evidence even if another test passes the same kind of reference.
select name, field, target, input, count(*) as sites, sum(negative) as expects_rejection
from transfer where name<>target
group by name,field,target,input order by name,target;

-- The enclosing branch is essential when recovering a conditional constraint.
select name, fields, enclosing, condition, rejection
from guard where fields <> '[]' and name in ('get_motion_vocab','create_exhibit');

-- Tool visibility is a necessary filter. Field access and live state still need checks.
select a.profile, count(distinct t.name || '>' || t.target) as pairs_with_both_tools
from transfer t join visible a on a.name=t.name
join visible b on b.name=t.target and b.profile=a.profile
where t.name<>t.target group by a.profile;
