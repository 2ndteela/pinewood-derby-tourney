# Architecture

## Database

### Entity relationships

```mermaid
erDiagram
    Events ||--o{ Heats : has
    Events ||--o{ Competitors : registers
    Heats ||--o{ HeatCompetitorsRelation : "runs in"
    Competitors ||--o{ HeatCompetitorsRelation : "races in"

    Events {
        ID id PK
        String name
        String date "YYYY-MM-DD"
        String format "enum: Format"
        String formatOptions "JSON"
        Int rngSeed
        Int laneCount
        String status "enum: EventStatus"
    }
    Heats {
        ID id PK
        Int eventId FK
        Int sequence
        String stage "enum: HeatStage"
        Int round
        String bracket "enum: Bracket, nullable"
        Int pool "nullable"
        Int advance "nullable"
        String label
        Long completedAt "milliseconds, nullable"
    }
    Competitors {
        ID id PK
        Int eventId FK
        String name
        String nickname
        Int carNumber
        String color
        Boolean isExhibition
    }
    HeatCompetitorsRelation {
        ID id PK
        Int heatId FK
        Int competitorId FK
        Int lane
        Int placement "nullable"
    }
```

### Tables

#### Events

| Column          | Type   | Notes                                                        |
| --------------- | ------ | ------------------------------------------------------------ |
| `id`            | ID     | Primary key                                                  |
| `name`          | String |                                                              |
| `date`          | String | Calendar day of the race, `YYYY-MM-DD` (EF `DateOnly`, stored as `TEXT`); no time zone |
| `format`        | String | [`Format`](#format) enum                                     |
| `formatOptions` | String | JSON, shape depends on `format`; see [Format options](#format-options) |
| `rngSeed`       | Int    | Seeds every random draw so the event can be replayed exactly |
| `laneCount`     | Int    |                                                              |
| `status`        | String | [`EventStatus`](#eventstatus) enum                           |

#### Heats

| Column        | Type    | Notes                                                                    |
| ------------- | ------- | ------------------------------------------------------------------------ |
| `id`          | ID      | Primary key                                                              |
| `eventId`     | Int     | Foreign key → `Events.id`                                                |
| `sequence`    | Int     | Running order within the event, starting at 1                           |
| `stage`       | String  | [`HeatStage`](#heatstage) enum                                           |
| `round`       | Int     | Round within the stage. `0` for bracket pools                            |
| `bracket`     | String? | [`Bracket`](#bracket) enum. `bracket` format elimination heats only      |
| `pool`        | Int?    | 0-based pool index (`0` = Pool A). `bracket` format pool heats only      |
| `advance`     | Int?    | How many finishers move on. Elimination heats only; `null` = top half    |
| `label`       | String  | Display name, e.g. `Pool A`, `Losers R3`, `Grand Final`                  |
| `completedAt` | Long?   | Milliseconds. Null until results are entered                             |

The current heat is the lowest `sequence` with `completedAt` null. In `bracket` and `swiss`, the next round's heats are inserted when the last heat of the current round is completed, in the same transaction.

#### Competitors

| Column         | Type    | Notes                         |
| -------------- | ------- | ----------------------------- |
| `id`           | ID      | Primary key                   |
| `eventId`      | Int     | Foreign key → `Events.id`     |
| `name`         | String  | Racer's name                  |
| `nickname`     | String  | Car's name, optional          |
| `carNumber`    | Int     |                               |
| `color`        | String  | Hex, e.g. `#FF0000`           |
| `isExhibition` | Boolean | Ranked after all competitors  |

#### HeatCompetitorsRelation

| Column         | Type | Notes                          |
| -------------- | ---- | ------------------------------ |
| `id`           | ID   | Primary key                    |
| `heatId`       | Int  | Foreign key → `Heats.id`       |
| `competitorId` | Int  | Foreign key → `Competitors.id` |
| `lane`         | Int  | 1-based, `1..Events.laneCount` |
| `placement`    | Int? | Null until the heat is run     |

### Constraints

| Table                     | Unique                     | Why                                 |
| ------------------------- | -------------------------- | ----------------------------------- |
| `Heats`                   | `(eventId, sequence)`      | One heat per slot in the running order |
| `Competitors`             | `(eventId, carNumber)`     | No duplicate car numbers in a race  |
| `HeatCompetitorsRelation` | `(heatId, lane)`           | One car per lane                    |
| `HeatCompetitorsRelation` | `(heatId, competitorId)`   | A car runs once per heat            |

### Enums

Stored as strings so the database reads clearly in the sqlite CLI. Defined in code; the database does not hold a lookup table.

#### Format

| Value        | Description                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------ |
| `roundRobin` | Every car runs once in every lane each round. Rounds are added until every car has met every other. |
| `bracket`    | Pools run a round robin; the top half of each pool moves on to single or double elimination.     |
| `swiss`      | Round 1 is random; later rounds race cars with similar records against each other.               |
| `custom`     | Heats are built by hand.                                                                         |

#### EventStatus

| Value     | Meaning                                         |
| --------- | ----------------------------------------------- |
| `setup`   | Registering cars, choosing a format             |
| `running` | Heats are drawn and results are being entered   |
| `done`    | Every heat has results and a winner is decided  |

#### HeatStage

| Value        | Used by      | Meaning                                    |
| ------------ | ------------ | ------------------------------------------ |
| `roundRobin` | `roundRobin` | A round-robin heat                         |
| `pool`       | `bracket`    | Pool play that seeds the bracket           |
| `elim`       | `bracket`    | Elimination heat; see `bracket` column     |
| `swiss`      | `swiss`      | A Swiss round                              |
| `final`      | `swiss`      | Top-cut final (lane rotation)              |
| `custom`     | `custom`     | Hand-built heat                            |

#### Bracket

| Value        | Meaning                                       |
| ------------ | --------------------------------------------- |
| `winners`    | Winners bracket (the only one in single elim) |
| `losers`     | Losers bracket (double elim)                  |
| `grandFinal` | Winners champion vs. losers champion          |

### Format options

`Events.formatOptions` holds only the keys for the event's format.

| Format       | Key             | Type                  | Default   | Meaning                                                |
| ------------ | --------------- | --------------------- | --------- | ------------------------------------------------------ |
| `roundRobin` | `rounds`        | Int?                  | `null`    | Number of rounds; `null` = enough for full coverage    |
| `bracket`    | `elimination`   | `single` \| `double`  | `single`  |                                                        |
| `bracket`    | `nonQualifiers` | `out` \| `losers`     | `out`     | Double only: cars that miss the pool cut start in the losers bracket |
| `swiss`      | `mode`          | `topCut` \| `strikeOut` | `topCut` | Top cut ends in a lane-rotation final; strike-out runs until one car is left |
| `swiss`      | `strikes`       | Int                   | `2`       | Strike-out only: strikes before a car is out           |
| `custom`     | —               |                       |           |                                                        |

Example:

```json
{ "elimination": "double", "nonQualifiers": "losers" }
```

## Engine

`server/Derby.Engine` holds the tournament rules, ported from the original JS engine. It has no database or HTTP code; the API loads an event's heats, calls the engine, and saves what comes back.

| Call | Returns |
| --- | --- |
| `GenerateInitialHeats(spec, seed)` | Heats drawn when the race starts (null for `custom`) |
| `GenerateNextHeats(spec, heats, seed)` | The next round once every heat has results; empty when the event is over |
| `Order(spec, heats)` | Finish order by the format's rules (null for `roundRobin` / `custom`: rank by points) |
| `Standings(spec, heats, isExhibition)` | Places, with every competitor ahead of exhibition cars |

- **Cars by index.** The engine refers to cars as `0..carCount-1`. The API maps them to competitors ordered by `Competitors.id`.
- **Lanes.** 0-based in the engine, 1-based in the database.
- **Points.** 1st place scores the lane count, each place after scores one less (4 lanes: 4-3-2-1).
- **Randomness.** Every draw uses `Events.rngSeed` mixed with the number of heats already drawn, so each call is a pure function of (spec, heats, seed). Nothing else has to be stored to replay an event.
- **Parity tests.** `Derby.Engine.Tests` replays 544 races recorded from the JS engine and checks each heat and the final standings match.
