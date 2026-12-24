import { useEffect, useState } from 'react';
import Icon from './Icon';
import { onToast, toast } from '../lib/toast';

const Toaster = () => {
  const [items, setItems] = useState([]);
  const remove = (id) => setItems((list) => list.filter((item) => item.id !== id));

  useEffect(() => {
    const off = onToast((item) => {
      setItems((list) => [...list.slice(-2), item]);
      setTimeout(() => setItems((list) => list.filter((i) => i.id !== item.id)), item.duration);
    });
    const onFull = () => toast('This browser is out of storage. Delete old notes or export a backup from Settings.', { type: 'error' });
    window.addEventListener('padhai:storage-full', onFull);
    return () => {
      off();
      window.removeEventListener('padhai:storage-full', onFull);
    };
  }, []);

  return (
    <div className="no-print fixed z-[90] left-1/2 -translate-x-1/2 bottom-24 lg:bottom-8 w-[min(92vw,26rem)] flex flex-col gap-2" role="status" aria-live="polite">
      {items.map((item) => (
        <div key={item.id} className="animate-fade-in-up flex items-center gap-3 rounded-card bg-neutral text-neutral-content shadow-pop pl-4 pr-2 py-2.5">
          {item.type !== 'info' && (
            <Icon name={item.type === 'error' ? 'close' : 'check'} className={item.type === 'error' ? 'text-[#ffb3a6]' : 'text-[#8fe3b5]'} />
          )}
          <p className="flex-1 leading-snug">{item.message}</p>
          {item.action && (
            <button
              className="btn btn-sm btn-ghost font-bold underline underline-offset-4"
              onClick={() => {
                item.action.run();
                remove(item.id);
              }}
            >
              {item.action.label}
            </button>
          )}
          <button className="btn btn-sm btn-ghost btn-circle" aria-label="Dismiss" onClick={() => remove(item.id)}>
            <Icon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
};

export default Toaster;
