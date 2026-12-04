import { useState } from 'react';
import { CONTENT } from '../content/content';

// Formulaire de « réservation » (= prise de contact) partagé entre la salle 3D
// et le mode classique. Envoi RÉEL sans backend : POST AJAX vers FormSubmit
// (https://formsubmit.co) — le visiteur n'a besoin d'AUCUN client mail
// configuré. Si le service ne répond pas (réseau, adblock…), repli
// automatique sur un mailto pré-rempli. `variant` = 'paper' | 'dark'.
// Bornes de saisie : limitent l'abus du relais FormSubmit (pavés de spam).
const MAX = { name: 80, email: 254, msg: 3000 };

export function ReservationForm({ variant = 'dark' }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [honey, setHoney] = useState(''); // piège anti-spam : invisible, un humain le laisse vide
  const [status, setStatus] = useState('idle'); // idle | sending | sent | fallback
  const c = CONTENT.contact;
  // Le nom finit dans l'objet du mail : on retire les caractères de contrôle
  // (CR/LF…) pour qu'aucune saisie ne puisse injecter d'en-tête.
  const subject = `Réservation — ${name.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim() || 'via Le Poste'}`;

  const mailto =
    `mailto:${c.email}` +
    `?subject=${encodeURIComponent(subject)}` +
    `&body=${encodeURIComponent(`${msg}\n\n— ${name}${email ? ' · ' + email : ''}`)}`;

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;
    setStatus('sending');
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${c.email}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name,
          email,
          message: msg,
          _subject: subject,
          _template: 'table',
          _captcha: 'false',
          _honey: honey,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || String(data.success) === 'false') throw new Error('refus');
      setStatus('sent');
    } catch {
      // Service injoignable → on ouvre le client mail du visiteur, pré-rempli
      window.location.href = mailto;
      setStatus('fallback');
    }
  };

  return (
    <form className={`resa-form resa-${variant}`} onSubmit={submit}>
      {/* Honeypot FormSubmit : les bots remplissent tout, le service jette
          alors l'envoi côté serveur. display:none = jamais vu par un humain. */}
      <input
        type="text"
        name="_honey"
        value={honey}
        onChange={(e) => setHoney(e.target.value)}
        style={{ display: 'none' }}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      <div className="resa-row">
        <input
          aria-label="Votre nom"
          placeholder="Votre nom"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={MAX.name}
          required
        />
        <input
          aria-label="Votre email"
          type="email"
          placeholder="Votre email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={MAX.email}
        />
      </div>
      <textarea
        aria-label="Votre message"
        placeholder="Votre projet, une opportunité, un bonjour…"
        rows={3}
        value={msg}
        onChange={(e) => setMsg(e.target.value)}
        maxLength={MAX.msg}
      />
      <button type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Envoi en cours…' : 'Réserver une table ✉'}
      </button>
      {status === 'sent' && (
        <p className="resa-sent" role="status">
          ✅ Réservation reçue — je reviens vers vous sous 24 h, promis. Merci !
        </p>
      )}
      {status === 'fallback' && (
        <p className="resa-sent" role="status">
          ✉ Le service d'envoi n'a pas répondu : votre client mail s'ouvre avec
          le message pré-rempli. Sinon, écrivez directement à{' '}
          <a href={`mailto:${c.email}`}>{c.email}</a>.
        </p>
      )}
    </form>
  );
}
