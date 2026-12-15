module.exports = function AutoBeer(mod) {

	mod.game.initialize(["me.abnormalities", "inventory"]);
	const { player } = mod.require.library;
	let delay = false;
	// Bloodmoon: the game data calls the Valkyrie "glaiver"; the config key is "valkyrie"
	const CLASS_KEYS = { glaiver: "valkyrie" };

	mod.command.add("beer", {
		$default() {
			mod.settings.enabled = !mod.settings.enabled;
			mod.command.message(`Auto beer: ${mod.settings.enabled ? "on" : "off"}`);
		},
		abnormal() {
			mod.settings.abnormal = !mod.settings.abnormal
			if (mod.settings.skill || mod.settings.skill_inst) {mod.settings.skill = false; mod.settings.skill_inst = false}
			mod.command.message(`Auto beer on your burst buff: ${mod.settings.abnormal ? "on" : "off"}`);
		},
		skill(arg) {
			if (arg != null) {mod.settings.skill_id = parseInt(arg);	mod.settings.skill = true;
				mod.command.message(`Trigger skill set to ${mod.settings.skill_id}`);
				if (mod.settings.abnormal || mod.settings.skill_inst) {mod.settings.abnormal = false; mod.settings.skill_inst = false}}
			if (!arg) {
				mod.settings.skill = !mod.settings.skill
				if (mod.settings.abnormal || mod.settings.skill_inst) {mod.settings.abnormal = false; mod.settings.skill_inst = false}
			}
			mod.command.message(`Auto beer on skill: ${mod.settings.skill ? "on" : "off"}`);
		},
		skillinst(arg) {
			if (arg != null) {mod.settings.skill_id = parseInt(arg);	mod.settings.skill_inst = true;
				mod.command.message(`Trigger instance skill set to ${mod.settings.skill_id}`);
				if (mod.settings.abnormal || mod.settings.skill) {mod.settings.abnormal = false; mod.settings.skill = false}}
			if (!arg) {
				mod.settings.skill_inst = !mod.settings.skill_inst;
				if (mod.settings.abnormal || mod.settings.skill) {mod.settings.abnormal = false; mod.settings.skill = false}
			}
			mod.command.message(`Auto beer on instance skill: ${mod.settings.skill_inst ? "on" : "off"}`);
		},
		item(arg) {
			if (isNaN(arg)) {
				const idMatch = arg.match(/#(\d*)@/);
				if (idMatch) {
					const newItemId = parseInt(idMatch[1]);
					mod.settings.item = newItemId;
				}
			} else {
				mod.settings.item = parseInt(arg);
			}
			mod.command.message(`Item to use set to: ${mod.settings.item}`);
			mod.saveSettings();
		}
		
	});
	
	mod.hook("S_ABNORMALITY_BEGIN", "*", { order: Infinity, filter: { fake: null } }, event => {
		// Bloodmoon: only your own burst buffs, and only with "abnormal" on (was: anyone's buff while "abnormal" was on)
		if (!mod.game.me.is(event.target) || !mod.settings.abnormal) return;
		const burst = mod.settings.burst_abnormal[mod.game.me.class] || mod.settings.burst_abnormal[CLASS_KEYS[mod.game.me.class]];
		if (burst && burst.includes(event.id)) {
			useBeer();
		}
	});

	mod.hook("C_START_SKILL", "*", { order: Infinity, filter: { fake: null } }, event => {
		if (event.skill.id === mod.settings.skill_id && mod.settings.skill) {
			useBeer();
		}
	});

	mod.hook("C_START_INSTANCE_SKILL", "*", { order: Infinity, filter: { fake: null } }, event => {
		if (event.skill.id === mod.settings.skill_id && mod.settings.skill_inst) {
			useBeer();
		}
	});

	function useBeer() {
		if (!mod.settings.enabled || !mod.game.me.alive || delay) return; // Bloodmoon: "/beer" off now stops it
		delay = true; mod.setTimeout(()=> delay = false, 5000);
		const item = mod.settings.item;
		const beer = mod.game.inventory.bagOrPocketItems.find(x => x.id === item);
		if (beer && mod.game.inventory.findAllInBagOrPockets(beer.id).length !== 0) {
			useItem(beer.id, beer.dbid);
		}
	}
	
	function useItem(id, dbid) {
		if (!player) return;
		mod.send("C_USE_ITEM", "*", {
			gameId: mod.game.me.gameId,
			id,
			dbid,
			amount: 1,
			loc: player.loc,
			w: player.loc.w,
			unk4: true
		});
	}
};