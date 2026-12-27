-- Un voto pertenece a un lector (su token), no a una red.
--  Antes, toggle_vote rechazaba como «propio» cualquier voto desde la IP del autor. En una
--  casa, una oficina o una red móvil muchas personas comparten IP: ningún voto se guardaba.
--  1. set_vote solo compara el token. La IP sigue sirviendo para el límite de 60 en 10 minutos.
--  2. Recibe el voto final (1, -1 o 0 = sin voto) en vez de alternar: si la red corta la
--     respuesta y la petición se repite, el resultado es el mismo.
--  3. Devuelve la puntuación, así el navegador no necesita volver a pedir el hilo.
-- Solo añade: toggle_vote sigue ahí para la versión publicada. Se retira en la migración
-- siguiente, cuando el código nuevo ya esté en producción.

create function public.set_vote(
  p_comment_id uuid,
  p_voter_hash text,
  p_ip_hash text,
  p_value smallint
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_rate_max constant integer := 60;
  v_rate_window constant interval := interval '10 minutes';
  v_author_hash text;
  v_recent integer;
  v_score integer;
begin
  if p_value is null or p_value not in (-1, 0, 1)
     or p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$'
     or p_voter_hash is null or p_voter_hash !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid-vote');
  end if;

  -- Espacio 2: votos por IP. El límite va antes de leer nada: cada intento cuenta.
  perform pg_advisory_xact_lock(2, hashtext(p_ip_hash));

  select count(*) into v_recent
  from public.comment_vote_events
  where ip_hash = p_ip_hash and created_at > now() - v_rate_window;
  if v_recent >= v_rate_max then
    return jsonb_build_object('ok', false, 'error', 'rate-limited');
  end if;

  insert into public.comment_vote_events (ip_hash) values (p_ip_hash);
  -- Limpieza global: ninguna IP deja rastro más allá de la ventana del límite.
  delete from public.comment_vote_events where created_at < now() - v_rate_window;

  select author_token_hash into v_author_hash from public.comments where id = p_comment_id;
  if not found or public.comment_open_depth(p_comment_id) is null then
    return jsonb_build_object('ok', false, 'error', 'not-found');
  end if;
  if v_author_hash = p_voter_hash then
    return jsonb_build_object('ok', false, 'error', 'own-comment');
  end if;

  -- Espacio 3: un mismo lector sobre un mismo comentario.
  perform pg_advisory_xact_lock(3, hashtext(p_comment_id::text || p_voter_hash));

  if p_value = 0 then
    delete from public.comment_votes where comment_id = p_comment_id and voter_hash = p_voter_hash;
  else
    begin
      insert into public.comment_votes (comment_id, voter_hash, ip_hash, value)
      values (p_comment_id, p_voter_hash, p_ip_hash, p_value)
      on conflict (comment_id, voter_hash)
      do update set value = excluded.value, ip_hash = excluded.ip_hash, created_at = now();
    exception
      -- El comentario desapareció entre la comprobación y el insert.
      when foreign_key_violation then
        return jsonb_build_object('ok', false, 'error', 'not-found');
    end;
  end if;

  select coalesce(sum(value), 0) into v_score from public.comment_votes where comment_id = p_comment_id;
  return jsonb_build_object('ok', true, 'score', v_score);
end;
$$;

-- El alias fijo se busca por lector en cada hilo que abre.
create index comments_author_created_idx on public.comments (author_token_hash, created_at desc);

revoke execute on function public.set_vote(uuid, text, text, smallint) from public, anon, authenticated;
grant execute on function public.set_vote(uuid, text, text, smallint) to service_role;
