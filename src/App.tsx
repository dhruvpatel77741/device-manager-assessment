import { useMemo, useState } from 'react';
import './App.css';
import LoginModal from './LoginModal';
import { snapshotUrl, useDiscovery } from './api';
import type { Device } from './types';
import {
	formatKind,
	formatRelativeTime,
	formatSerial,
	getDisplayName,
	getGroupName,
	matchesSearch,
} from './utils';

/**
 * This is our device discovery screen. It works, and it is bad.
 *
 * Everything the backend returns is on screen somewhere, which is most of the
 * problem. Rip it up.
 */

type StatusFilter = 'all' | 'online' | 'offline' | 'favorites' | 'auth-failed';
type SortOption = 'favorites' | 'name' | 'status' | 'lastSeen' | 'ip';
type ViewMode = 'grid' | 'table';

function StatusBadge({ online }: { online: boolean }) {
	return (
		<span
			className={`dm-badge ${online ? 'dm-badge--online' : 'dm-badge--offline'}`}
		>
			{online ? 'Online' : 'Offline'}
		</span>
	);
}

function AuthBadge({ authState }: { authState: Device['authState'] }) {
	if (authState === 'ok') {
		return <span className="dm-badge dm-badge--online">Logged in</span>;
	}
	if (authState === 'failed') {
		return <span className="dm-badge dm-badge--offline">Auth failed</span>;
	}
	return <span className="dm-badge">Not logged in</span>;
}

function SnapshotPreview({ device }: { device: Device }) {
	const [broken, setBroken] = useState(false);
	return (
		<div className="dm-snapshot">
			{device.snapshot && !broken ? (
				<img
					src={snapshotUrl(device.id)}
					alt={getDisplayName(device)}
					loading="lazy"
					onError={() => setBroken(true)}
				/>
			) : (
				<span>{device.online ? 'No snapshot' : 'Offline'}</span>
			)}
			<div className="dm-snapshot-badges">
				<StatusBadge online={device.online} />
				{device.favorite ? (
					<span className="dm-badge dm-badge--fav">Fav</span>
				) : null}
			</div>
		</div>
	);
}

export default function App() {
	const { devices, refresh } = useDiscovery();
	const [loginTarget, setLoginTarget] = useState<Device | null>(null);
	const [search, setSearch] = useState('');
	const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
	const [groupFilter, setGroupFilter] = useState('all');
	const [sortBy, setSortBy] = useState<SortOption>('favorites');
	const [viewMode, setViewMode] = useState<ViewMode>('grid');
	const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

	const stats = useMemo(() => {
		let online = 0;
		let favorites = 0;
		let authFailed = 0;
		for (const d of devices) {
			if (d.online) {
				online += 1;
			}
			if (d.favorite) {
				favorites += 1;
			}
			if (d.authState === 'failed') {
				authFailed += 1;
			}
		}
		return {
			total: devices.length,
			online,
			offline: devices.length - online,
			favorites,
			authFailed,
		};
	}, [devices]);

	const groups = useMemo(() => {
		const set = new Set<string>();
		for (const d of devices) {
			set.add(getGroupName(d));
		}
		return Array.from(set).sort((a, b) => a.localeCompare(b));
	}, [devices]);

	const filteredDevices = useMemo(() => {
		const list = devices.filter((d) => {
			if (!matchesSearch(d, search)) return false;
			if (groupFilter !== 'all' && getGroupName(d) !== groupFilter)
				return false;
			if (statusFilter === 'online' && !d.online) return false;
			if (statusFilter === 'offline' && d.online) return false;
			if (statusFilter === 'favorites' && !d.favorite) return false;
			if (statusFilter === 'auth-failed' && d.authState !== 'failed')
				return false;
			return true;
		});

		return [...list].sort((a, b) => {
			switch (sortBy) {
				case 'favorites':
					if (Boolean(a.favorite) !== Boolean(b.favorite)) {
						return a.favorite ? -1 : 1;
					}
					if (a.online !== b.online) return a.online ? -1 : 1;
					return getDisplayName(a).localeCompare(getDisplayName(b));
				case 'status':
					if (a.online !== b.online) return a.online ? -1 : 1;
					return getDisplayName(a).localeCompare(getDisplayName(b));
				case 'lastSeen':
					return b.lastSeen - a.lastSeen;
				case 'ip':
					return a.ip.localeCompare(b.ip, undefined, { numeric: true });
				default:
					return getDisplayName(a).localeCompare(getDisplayName(b));
			}
		});
	}, [devices, search, groupFilter, statusFilter, sortBy]);

	function toggleDetails(id: string) {
		setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
	}

	return (
		<main className="dm-shell">
			<header className="dm-header">
				<div>
					<h1 className="dm-title">Device Manager</h1>
					<div className="dm-summary">
						<span>{stats.total} total</span>
						<span>·</span>
						<span>{stats.online} online</span>
						<span>·</span>
						<span>{stats.offline} offline</span>
						<span>·</span>
						<span>{stats.favorites} favorites</span>
						{stats.authFailed > 0 ? (
							<>
								<span>·</span>
								<span>{stats.authFailed} auth failed</span>
							</>
						) : null}
					</div>
				</div>
				<button type="button" className="dm-btn" onClick={refresh}>
					Refresh
				</button>
			</header>

			<section className="dm-toolbar" aria-label="Filter and view controls">
				<input
					type="search"
					className="dm-search"
					placeholder="Search nickname, IP, model, serial, MAC, group..."
					value={search}
					onChange={(e) => setSearch(e.target.value)}
				/>
				<select
					className="dm-select"
					aria-label="Status filter"
					value={statusFilter}
					onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
				>
					<option value="all">All statuses</option>
					<option value="online">Online</option>
					<option value="offline">Offline</option>
					<option value="favorites">Favorites</option>
					<option value="auth-failed">Auth failed</option>
				</select>
				<select
					className="dm-select"
					aria-label="Group filter"
					value={groupFilter}
					onChange={(e) => setGroupFilter(e.target.value)}
				>
					<option value="all">All groups</option>
					{groups.map((g) => (
						<option key={g} value={g}>
							{g}
						</option>
					))}
				</select>
				<select
					className="dm-select"
					aria-label="Sort devices"
					value={sortBy}
					onChange={(e) => setSortBy(e.target.value as SortOption)}
				>
					<option value="favorites">Sort: Favorites</option>
					<option value="name">Sort: Name</option>
					<option value="status">Sort: Online</option>
					<option value="lastSeen">Sort: Last seen</option>
					<option value="ip">Sort: IP</option>
				</select>
				<fieldset className="dm-view-toggle m-0 border-0 p-0">
					<legend className="sr-only">View mode</legend>
					<button
						type="button"
						className={`dm-view-btn ${viewMode === 'grid' ? 'is-active' : ''}`}
						onClick={() => setViewMode('grid')}
					>
						Grid
					</button>
					<button
						type="button"
						className={`dm-view-btn ${viewMode === 'table' ? 'is-active' : ''}`}
						onClick={() => setViewMode('table')}
					>
						Table
					</button>
				</fieldset>
			</section>

			{filteredDevices.length === 0 ? (
				<div className="dm-empty">No matching devices.</div>
			) : viewMode === 'grid' ? (
				<section className="dm-grid" aria-label="Devices">
					{filteredDevices.map((d) => {
						const expanded = Boolean(expandedIds[d.id]);
						return (
							<article
								key={d.id}
								className={`dm-card ${d.online ? '' : 'is-offline'}`}
							>
								<SnapshotPreview device={d} />
								<div className="dm-card-body">
									<div className="flex items-start justify-between gap-2">
										<div className="min-w-0">
											<h2 className="dm-card-title">{getDisplayName(d)}</h2>
											<div className="dm-mono text-xs text-slate-500">
												{d.ip}
											</div>
										</div>
										<AuthBadge authState={d.authState} />
									</div>

									<div className="dm-tags">
										<span className="dm-tag">{getGroupName(d)}</span>
										<span className="dm-tag">{formatKind(d.kind)}</span>
										{d.model ? <span className="dm-tag">{d.model}</span> : null}
									</div>

									{expanded ? (
										<dl className="dm-details">
											<dt>Serial</dt>
											<dd className="dm-mono">{formatSerial(d.serial)}</dd>
											<dt>MAC</dt>
											<dd className="dm-mono">{d.mac || '-'}</dd>
											<dt>Firmware</dt>
											<dd className="dm-mono">{d.firmware || '-'}</dd>
										</dl>
									) : null}

									<div className="dm-card-footer">
										<span>{formatRelativeTime(d.lastSeen)}</span>
										<button
											type="button"
											className="dm-link-btn"
											onClick={() => toggleDetails(d.id)}
										>
											{expanded ? 'Hide' : 'Details'}
										</button>
										<button
											type="button"
											className="dm-btn dm-btn--primary"
											disabled={!d.online}
											onClick={() => setLoginTarget(d)}
										>
											{d.authState === 'ok' ? 'Re-auth' : 'Log in'}
										</button>
									</div>
								</div>
							</article>
						);
					})}
				</section>
			) : (
				<div className="dm-table-wrap">
					<table className="dm-table">
						<thead>
							<tr>
								<th>Device</th>
								<th>Status</th>
								<th>Group</th>
								<th>Kind</th>
								<th>Model</th>
								<th>IP</th>
								<th>Serial</th>
								<th>Firmware</th>
								<th>Auth</th>
								<th>Last seen</th>
								<th />
							</tr>
						</thead>
						<tbody>
							{filteredDevices.map((d) => (
								<tr
									key={d.id}
									className={`dm-row ${d.online ? '' : 'is-offline'}`}
								>
									<td>
										<strong>
											{d.favorite ? '★ ' : ''}
											{getDisplayName(d)}
										</strong>
									</td>
									<td>
										<StatusBadge online={d.online} />
									</td>
									<td>{getGroupName(d)}</td>
									<td>{formatKind(d.kind)}</td>
									<td>{d.model || '-'}</td>
									<td className="dm-mono">{d.ip}</td>
									<td className="dm-mono">{formatSerial(d.serial)}</td>
									<td className="dm-mono">{d.firmware || '-'}</td>
									<td>
										<AuthBadge authState={d.authState} />
									</td>
									<td>{formatRelativeTime(d.lastSeen)}</td>
									<td>
										<button
											type="button"
											className="dm-btn dm-btn--primary"
											disabled={!d.online}
											onClick={() => setLoginTarget(d)}
										>
											{d.authState === 'ok' ? 'Re-auth' : 'Log in'}
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}

			{loginTarget ? (
				<LoginModal
					device={loginTarget}
					onClose={() => setLoginTarget(null)}
					onDone={refresh}
				/>
			) : null}
		</main>
	);
}
