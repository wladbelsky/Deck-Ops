"""What the voices say (stage 11.4): who → what has happened → the ways to say it, which take turns. Spoken by tools/sound/voices.py.

- Only what the player may not have noticed and has not asked for themselves (the user, 2027-01-02): no "turning into the wind" to somebody who has just pressed
  the key, no landings on hold, no "landed". A pilot who has just been launched does say so: taken out once, and missed.
- Nothing is said that the radio's log does not say, in the game's own words (CLAUDE.md, "The words").
- A key that ends with `#` follows an aircraft's number, which is put together of digits: "two", "zero", "seven" + "landed."
- How long a thing takes, and until when, is for the log: no times are spoken."""

# the missions as they are spoken of (js/mission.js, `KINDS`; js/voice.js, `DID`)
MISSIONS = {
    "intercept": "Intercept mission",
    "boats": "Boat hunt",
    "sub": "Submarine hunt",
    "rescue": "Rescue mission",
    "medevac": "Medevac mission",
    "cover": "Landing cover mission",
    "wave": "Massed strike",
    "flagship": "Flagship strike",
    "evac": "Evacuation mission",
    "airlift": "Airlift mission",
    "csar": "Rescue escort mission",
    "cas": "Air support mission",
    "aew": "Early warning mission",
    "sead": "Air defense suppression",
    "jam": "Jamming mission",
    "escort": "Escort mission",
    "recon": "Recon mission",
    "antiship": "Anti-ship mission",
    "strike": "Strike mission",
    "patrol": "Patrol mission",
    "tanker": "Tanker mission",
    "alert": "Alert mission",
}
# nobody is told of these but when they fail
QUIET = ("csar", "aew", "escort", "tanker")

LINES = {
    # the Air Boss, over the deck's loudspeakers
    "boss": {
        "fire": ["Fire on deck! Move nearby aircraft away!", "Fire, fire on deck! Clear the area around it!"],
        "fireout": ["The fire is out. Good work, everybody.", "The fire is out. Back to work."],
        "crash": ["Collision on deck! Two aircraft need repair.", "Collision on deck! Watch where you are going!"],
        "pilots": ["Pilots are boarding for the next launch.", "Pilots, man your aircraft. The next launch is coming up."],
        "open": ["The launch window is open. Get them in the air.", "The launch window is open. Let's go, people."],
        "over": ["Shift over. Thank you, everybody.", "That's it. Shift over."],
    },
    # the landing signal officer
    "paddles": {
        "bolter": ["Bolter, bolter, bolter!"],
        "bolter#": ["bolter, going around."],
        "foul": ["Wave off, wave off! The landing area is blocked!", "Wave off! Go around, the landing area is blocked!"],
        "nowind": ["Wave off, wave off! No wind over the deck!", "Wave off! There is no wind over the deck!"],
        "final#": ["you're on glide path. Looking good.", "looking good. Keep it coming."],
    },
    # the approach controller
    "marshal": {
        "returning": ["Aircraft are returning. Get ready for landings.", "Landings begin soon. Clear the landing area."],
        "first#": ["is first to land. Clear the landing area.", "is coming in first. Keep the landing area clear."],
        "emergency#": ["has emergency fuel. One attempt only. Clear the landing area.", "is coming in on emergency fuel. Clear the landing area now."],
        "divert#": ["is low on fuel and is diverted ashore.", "is out of fuel for another try. It is diverted ashore."],
        "tank#": ["is refueling from the tanker.", "is going to the tanker."],
        "notanker": ["There is no tanker for these landings.", "No tanker for these landings."],
        "delay": ["Landings are delayed by the search."],
        "shore#": ["is flying in from shore.", "is coming in from shore."],
    },
    # the bridge, over the ship's loudspeakers
    "bridge": {
        "into": ["The ship is turning into the wind.", "This is the bridge. Turning into the wind."],
        "away": ["The ship is turning away from the wind.", "This is the bridge. Turning away from the wind."],
        "noroom": ["We are out of sea room. The ship is turning away from the wind.", "Out of sea room. Turning away from the wind."],
        "room": ["Sea room is available again.", "We have sea room again."],
        "overboard": ["Man overboard! Man overboard! Only helicopters can fly.", "Man overboard! Stop all launches and landings."],
        "rescued": ["The man is safe. Launches and landings resume.", "Man rescued. Launches and landings resume."],
        "hit": ["The ship is hit! Damage control teams to your stations!", "We are hit! Damage control teams to your stations!"],
        "supply": ["A supply helicopter is on its way. Clear its landing spot."],
        "supplied": ["Supplies delivered."],
        "ice": ["Aircraft on deck are icing up. Launches take longer now."],
    },
    # the combat information center: a little afraid
    "combat": {
        "missiles": ["Missiles inbound! The ship is under attack!", "Missiles inbound, missiles inbound! Brace for impact!"],
        "missile": ["Missile inbound! The ship is under attack!"],
        "torpedoes": ["Torpedoes in the water! Brace for impact!"],
        "torpedo": ["Torpedo in the water! Brace for impact!"],
        "clear": ["The attack is over.", "No more missiles. The attack is over."],
        "intercept": ["Threat inbound! Launch the interceptors now!", "Threat inbound. We need fighters in the air."],
        "boats": ["Fast boats are closing in on the ship! Launch now!"],
        "sub": ["A submarine is closing in on the ship! Launch the helicopter now!"],
        "cas": ["Allies need air support. Launch as soon as you can."],
        "rescue": ["A pilot is down. Launch the rescue helicopter."],
        "csar": ["The rescue helicopter needs an escort. Launch it now."],
        "medevac": ["We have a patient for shore. Launch the helicopter."],
        "urgent": ["Urgent mission. Launch as soon as you can.", "We have a new urgent mission."],
        "alert": ["Keep a fighter ready on a catapult."],
        "lost": ["We lost an aircraft. The pilot ejected.", "Aircraft shot down. The pilot ejected."],
        # (every kind of mission by its name: "mission successful" alone sounded as if the game were won — the user)
        **{
            f"{k}{r}": [f"{name} {w}."]
            for k, name in MISSIONS.items()
            for r, w in (("ok", "successful"), ("part", "partly successful"), ("bad", "failed"))
            if r == "bad" or k not in QUIET
        },
        "escorts": ["Our escorts stopped the threat."],
        "sunk": ["We lost an escort. It is going down."],
        "escorthit": ["An escort is hit, but it stays afloat."],
    },
    # deck control
    "deck": {
        **{f"cat{n}": [f"Catapult {w} is out of order."] for n, w in enumerate("one two three four".split(), 1)},
        **{f"catok{n}": [f"Catapult {w} is working again."] for n, w in enumerate("one two three four".split(), 1)},
        **{f"lift{n}": [f"Elevator {w} is out of order."] for n, w in enumerate("one two three four".split(), 1)},
        **{f"liftok{n}": [f"Elevator {w} is working again."] for n, w in enumerate("one two three four".split(), 1)},
        "fault#": ["has an engine fault. Tow it to a parking spot.", "won't start. Engine fault. Get a tug over there."],
        "tire#": ["burst a tire on landing. It needs a tug.", "has a burst tire. Get a tug ready."],
        "repair#": ["needs repair on deck.", "needs a repair crew."],
        "below#": ["needs repair in the hangar.", "has to go to the hangar for repair."],
        "fixed#": ["is repaired.", "is repaired and ready for work."],
        "safe#": ["weapon made safe."],
        "scorched#": ["was damaged by the fire."],
        "waits#": ["is waiting on the landing area. Get it clear."],
        "missed#": ["missed its launch."],
    },
}
# the pilots: each says it in their own way
LINES["young"] = {
    "final#": ["on final, coming in.", "I have the deck in sight. Be right there."],
    "airborne#": ["airborne.", "airborne. See you later."],
    "low#": ["I'm low on fuel here.", "fuel is getting low. I'd like to land now."],
    "hung#": ["I've got a hung weapon.", "hung weapon. It likes me too much to leave."],
}
LINES["woman"] = {
    "final#": ["on final, coming in.", "I see the deck. Coming in."],
    "airborne#": ["airborne.", "airborne and climbing."],
    "low#": ["I'm low on fuel here.", "I don't have much fuel left."],
    "hung#": ["I've got a hung weapon.", "one weapon did not release. Be careful with it."],
}
LINES["veteran"] = {
    "final#": ["on final, coming in.", "deck in sight. Coming in."],
    "airborne#": ["airborne.", "airborne. On my way."],
    "low#": ["I'm low on fuel here.", "low fuel. I need that deck."],
    "hung#": ["I've got a hung weapon.", "hung weapon on board. Stay clear of it."],
}

PILOTS = ("young", "woman", "veteran")
# who says aircraft's numbers. A number is put together of digits by the game (the user), and each digit is there three times, as it is said at the beginning,
# in the middle and at the end of a number: ten numbers in which every digit has every place once
COUNT = ("paddles", "marshal", "deck", *PILOTS)
# ("niner", as on a real radio: through ours "nine" was taken for "five" by the user)
DIGIT = "zero one two three four five six seven eight niner".split()
NUMBERS = [(i, (i * 3 + 1) % 10, (i * 7 + 4) % 10) for i in range(10)]


def jobs(who):
    """→ [(name of the recording, its words)]; n<digits> is cut into three afterwards"""
    out = [(f"{k.replace('#', '_')}{'' if k.endswith('#') else '-'}{i + 1}", t) for k, all in LINES[who].items() for i, t in enumerate(all)]
    if who in COUNT:
        out += [("n" + "".join(map(str, n)), ", ".join(DIGIT[d] for d in n).capitalize() + ",") for n in NUMBERS]
    return out
