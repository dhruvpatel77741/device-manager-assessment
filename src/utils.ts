import type { Device } from './types';

export function formatSerial(serial: Device['serial']): string {
	if (serial === undefined || serial === null) {
		return '-';
	}
	const value = String(serial).trim();
	return value || '-';
}

export function getDisplayName(d: Device): string {
	const nickname = d.nickname?.trim();
	if (nickname) {
		return nickname;
	}
	const model = d.model?.trim();
	if (model) {
		return `${model} (${d.ip})`;
	}
	return d.ip;
}

export function getGroupName(d: Device): string {
	const group = d.group?.trim();
	return group || 'Ungrouped';
}

export function formatKind(kind: Device['kind']): string {
	const value = kind?.trim();
	if (!value) {
		return 'Device';
	}
	return value[0].toUpperCase() + value.slice(1);
}

export function formatRelativeTime(epochMs: number): string {
	if (!epochMs) {
		return '-';
	}
	const diffSec = Math.max(0, Math.floor((Date.now() - epochMs) / 1000));
	if (diffSec < 10) {
		return 'Just now';
	}
	if (diffSec < 60) {
		return `${diffSec}s ago`;
	}
	const diffMin = Math.floor(diffSec / 60);
	if (diffMin < 60) {
		return `${diffMin}m ago`;
	}
	const diffHr = Math.floor(diffMin / 60);
	if (diffHr < 24) {
		return `${diffHr}hr ago`;
	}
	return new Date(epochMs).toLocaleDateString();
}

export function matchesSearch(d: Device, rawQuery: string): boolean {
	const query = rawQuery.trim().toLowerCase();
	if (!query) {
		return true;
	}
	const fields = [
		d.ip,
		d.nickname,
		d.group,
		d.model,
		d.serial !== undefined && d.serial !== null ? String(d.serial) : '',
		d.mac,
		d.firmware,
		d.kind,
	];
	return fields.some((field) => field?.toLowerCase().includes(query));
}
