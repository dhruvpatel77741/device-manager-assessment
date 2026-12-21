import { useEffect, useState } from 'react';
import { authenticate } from './api';
import type { Device } from './types';
import { getDisplayName } from './utils';
import './App.css';

export default function LoginModal({
	device,
	onClose,
	onDone,
}: {
	device: Device;
	onClose: () => void;
	onDone: () => void;
}) {
	const [username, setUsername] = useState('admin');
	const [password, setPassword] = useState('admin');
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		function onKeyDown(e: KeyboardEvent) {
			if (e.key === 'Escape' && !busy) {
				onClose();
			}
		}
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [busy, onClose]);

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setBusy(true);
		setFailed(false);
		try {
			const ok = await authenticate(device.id, username, password);
			if (ok) {
				onDone();
				onClose();
				return;
			}
			setFailed(true);
		} catch {
			setFailed(true);
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="dm-backdrop">
			<dialog open className="dm-modal" aria-labelledby="dm-login-title">
				<h2 id="dm-login-title" className="text-lg font-semibold">
					Log in to {getDisplayName(device)}
				</h2>
				<p className="dm-mono mb-4 text-xs text-slate-500">{device.ip}</p>

				<form onSubmit={(e) => void handleSubmit(e)}>
					<div className="dm-field">
						<label htmlFor="dm-username">Username</label>
						<input
							id="dm-username"
							value={username}
							onChange={(e) => setUsername(e.target.value)}
							autoComplete="username"
							required
						/>
					</div>

					<div className="dm-field">
						<label htmlFor="dm-password">Password</label>
						<input
							id="dm-password"
							type="password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							autoComplete="current-password"
							required
						/>
					</div>

					{failed ? (
						<div className="dm-error" role="alert">
							Login failed. Check credentials and try again.
						</div>
					) : null}

					<div className="dm-modal-actions">
						<button
							type="button"
							className="dm-btn"
							onClick={onClose}
							disabled={busy}
						>
							Cancel
						</button>
						<button
							type="submit"
							className="dm-btn dm-btn--primary"
							disabled={busy}
						>
							{busy ? 'Logging in...' : 'Log in'}
						</button>
					</div>
				</form>
			</dialog>
		</div>
	);
}
