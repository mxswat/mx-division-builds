import { BehaviorSubject, combineLatest, timer } from "rxjs";
import { debounce } from "rxjs/operators";
import StatsService from "./statsService";

// Normal weapons need less than 100
const MAX_DATA_POINTS = 1000;

class DPSChartCoreService {
	_subjects = {
		Primary: new BehaviorSubject(),
		Secondary: new BehaviorSubject(),
		SideArm: new BehaviorSubject(),
	};

	saveCurrentStatsForComparison() {}

	/**
	 * Sent data to build a trace for the primary, secondary and sidearm
	 * @param {*} slot
	 * @param {*} weaponStats
	 */
	addCoreWeaponTrace(slot, weaponStats) {
		this._subjects[slot].next(this.buildTrace(slot, weaponStats));
	}

	buildTrace(slot, weaponStats) {
		if (weaponStats.weaponName == null) {
			return undefined;
		}

		let timeToEmptyMagazine = weaponStats.timeToEmptyMagazine;
		const timePerMagazine = timeToEmptyMagazine + weaponStats.reloadSpeed;
		// Negative values can make the time 0 or negative, nothing to draw then
		const dataPointsCount =
			timePerMagazine > 0
				? Math.min(Math.round(60000 / timePerMagazine), MAX_DATA_POINTS)
				: 0;
		const dataPointsToRenderCount = dataPointsCount + 1;
		let damageDelta = 0;
		let timeDelta = 0;
		const timeAxis = new Array(dataPointsToRenderCount);
		const damageAxis = new Array(dataPointsToRenderCount);
		timeAxis[0] = 0;
		damageAxis[0] = 0;
		for (let i = 1; i < dataPointsToRenderCount; i++) {
			const isReloadingTime = !(i % 2); // not (i % 2) becuse the first iteration is always not reloading
			let damage = !isReloadingTime
				? Number(weaponStats.dmgToOutOfCoverArmoredPerMag) + damageDelta
				: damageDelta;
			let time = isReloadingTime
				? timeDelta + weaponStats.reloadSpeed
				: timeDelta + timeToEmptyMagazine;
			timeAxis[i] = time / 1000;
			damageAxis[i] = this.roundValue(damage);
			timeDelta = time;
			damageDelta = damage;
		}

		return {
			name: `${slot}: ${weaponStats.weaponName}`,
			x: timeAxis,
			y: damageAxis,
		};
	}

	// I know I know it's duplicated code
	// I will make it common soon(TM)
	roundValue(number) {
		return Number(Number(number).toFixed(2));
	}

	subscribeToCoreWeaponsTrace() {
		return combineLatest([
			this._subjects.Primary,
			this._subjects.Secondary,
			this._subjects.SideArm,
		]).pipe(debounce(() => timer(300)));
	}

	// Returns the traces instead of sending them to the subjects,
	// the chart listens to those and would redraw forever
	getTracesWithCHCandHSD(chc, hsd) {
		return ["Primary", "Secondary", "SideArm"].map((slot) =>
			this.buildTrace(
				slot,
				StatsService.getWeaponStatsPerSlot(slot, chc, hsd)
			)
		);
	}
}

const DPSChartCoreServiceInst = new DPSChartCoreService();

export default DPSChartCoreServiceInst;
