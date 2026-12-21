# tidewatch

tidewatch reads tide tables for a harbour and sends a message before the water is too low for a boat to leave.

## Install

```bash
npm install -g tidewatch
```

## Use

```bash
tidewatch --harbour "Den Helder" --draught 1.8
```

| Option | Meaning | Default |
| --- | --- | --- |
| `--harbour` | Name of the harbour | none |
| `--draught` | Draught of the boat in metres | 1.5 |
| `--margin` | Extra water under the keel in metres | 0.3 |

## Licence

MIT
