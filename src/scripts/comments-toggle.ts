interface Talk {
  open: boolean;
  addEventListener(type: 'toggle', listener: () => void): void;
}

interface Options {
  hash: string;
  load: () => Promise<unknown>;
  onError: () => void;
}

// Los comentarios son opcionales: su código y su consulta esperan a que alguien abra la sección.
export const openOnDemand = (details: Talk, { hash, load, onError }: Options) => {
  let requested = false;

  const request = () => {
    if (!details.open || requested) return;
    requested = true;
    load().catch(() => {
      requested = false;
      onError();
    });
  };

  details.addEventListener('toggle', request);
  if (hash === '#comentarios') details.open = true;
  request();
};
