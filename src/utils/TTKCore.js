import { BehaviorSubject, combineLatest, timer } from "rxjs";
import { debounce } from "rxjs/operators";
import StatsService from "./statsService";
import enemyHealthByPlayerScaling from "./enemyHealth";

// More than this counts as not able to kill the enemy
const MAX_MAGAZINES = 5000;

class DPSChartCoreService {
	_subjects = {
		Primary: new BehaviorSubject(),
		Secondary: new BehaviorSubject(),
		SideArm: new BehaviorSubject(),
	};

	subscribeToCoreWeaponData() {
		return combineLatest([
			this._subjects.Primary,
			this._subjects.Secondary,
			this._subjects.SideArm,
		]).pipe(debounce(() => timer(300)));
	}

	addCoreWeaponData(slot, weaponStats) {
		this._subjects[slot].next(this.buildTables(weaponStats));
	}

	buildTables(weaponStats) {
		if (weaponStats.weaponName == null) {
			return undefined;
		}

		const weaponTTKData = [];
		for (let i = 0; i < enemyHealthByPlayerScaling.length; i++) {
			// const playerScaling = enemyHealthByPlayerScaling[i];
			const playerScalingData = enemyHealthByPlayerScaling[i];
			const headers = ["   ", "Normal", "Veteran", "Elite", "Named"];
			const enemyTypes = ["Normal", "Veteran", "Elite", "Named"];
			const rowData = [];
			for (const difficulty in playerScalingData) {
				// Row Name is first in current Row
				const currentRow = [difficulty];
				const currentScaling = playerScalingData[difficulty];
				for (let j = 0; j < enemyTypes.length; j++) {
					// Get the ratio for the current enemytype
					const ratio = currentScaling.Ratio[j];
					// const enemyType = enemyTypes[j];
					const enemyHP = currentScaling.RedHP * ratio;
					const results = this.timeToKillBulletToKill(
						weaponStats,
						enemyHP
					);
					currentRow.push(
						results
							? `${results.timePassed.toFixed(
									1
							  )}s / ${results.shotsFired.toFixed(0)} `
							: "-"
					);
				}
				rowData.push(currentRow);
			}
			weaponTTKData.push({ rowData, headers });
		}
		return {
			weaponName: weaponStats.weaponName,
			tables: weaponTTKData,
		};
	}

	// Reduce enemyHP until it's 0, returns undefined when the weapon can not do that
	timeToKillBulletToKill(weaponStats, enemyHP) {
		const {
			dmgToOutOfCoverArmored,
			dmgToOutOfCoverArmoredPerMag,
			totalMagSize,
			rpm,
		} = weaponStats;
		// Negative values can bring the damage or the magazine down to 0 or less
		if (
			!(dmgToOutOfCoverArmored > 0 && totalMagSize > 0) ||
			enemyHP / dmgToOutOfCoverArmoredPerMag > MAX_MAGAZINES
		) {
			return undefined;
		}

		let shotsFired = 0;
		let timePassed = 0;
		while (enemyHP > dmgToOutOfCoverArmoredPerMag) {
			enemyHP -= dmgToOutOfCoverArmoredPerMag;
			shotsFired += totalMagSize;
			timePassed += weaponStats.timeToEmptyMagazine + weaponStats.reloadSpeed;
		}
		// When it is exactly one magazine the bullets are not counted
		if (enemyHP < dmgToOutOfCoverArmoredPerMag) {
			shotsFired += Math.ceil(enemyHP / dmgToOutOfCoverArmored);
			// -1 because the first shot should always show 0s on the TTK
			timePassed += (shotsFired / (rpm / 60) - 1 / (rpm / 60)) * 1000;
			timePassed = timePassed / 1000;
		}
		return { shotsFired, timePassed };
	}

	// Returns the tables instead of sending them to the subjects,
	// the component listens to those and would recalculate forever
	getTablesWithCHCandHSD(chc, hsd) {
		return ["Primary", "Secondary", "SideArm"].map((slot) =>
			this.buildTables(
				StatsService.getWeaponStatsPerSlot(slot, chc, hsd)
			)
		);
	}
}

export default new DPSChartCoreService();
