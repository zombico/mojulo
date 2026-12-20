# Simulation computing research

This branch preserves the experiments for the virtual ISA, MMU and causal clocks. The installed runtime is unchanged. Study numbers here belong to the ISA track. Forward Context has a separate series.

Start with the [ISA contract](Mojulo-ISA.md), its [machine-readable catalogue](Mojulo-ISA.json) and [MMU pilot](../mmu/README.md). The MMU series covers projected reads, operator replacement, range, interrupts and provider compatibility. Mandala.html is the frozen fixture used by the digest-checked simulator.

| Study | Question |
|---|---|
| [18](study18/Study-18-ISA.md) | Can discovery distinguish a local water observation from lateral transfer? |
| [19](study19/Study-19-ISA.md) | Which guarantees establish physical retention? |
| [20](study20/Study-20-Registry.md) | Can a registry check dependencies and explain a binding? |
| [21](study21/Study-21.md) | Can different providers establish the same observation? |
| [22](study22/Study-22.md) | How much monitoring fits in a byte budget? |
| [23](study23/Study-23.md) | When does a saved map remain valid? |
| [24](study24/Study-24.md) | How far does supervision extend through an operator change? |
| [25](study25/Study-25.md) | How much external repair does relationship guidance save? |
| [26](study26/Study-26.md) | How do message limits interact with simulated time and reply latency? |
| [27](study27/Study-27.md) | Which clock policies preserve exact history? |

## Replay

Use a disposable checkout. Some scripts regenerate evidence files in place. From this directory with Node 24.24.0, Python 3.12 and sha256sum, run the following. The tokenizer downloads its encoding on first use.

```sh
set -e
(cd ../mmu && node --test mmu.test.mjs)
(cd ../mmu/irq && node --test checks.test.mjs)
sh ../mmu/compat/verify.sh
sh study22/verify.sh
sh study23/verify.sh
sh study24/verify.sh
python3 -m pip install -r study25/requirements.txt -r study26/requirements.txt -r study27/requirements.txt
for n in 25 26 27
do
  sh study$n/verify.sh
done
```

Study 22 replays Studies 18–21. Bulk tables, replayable traces and Python caches are omitted where scripts regenerate them. Study 27 preserves original timing observations in measured.csv and measured-times.csv. Host timings vary. The 2,048-byte observation studies and 2,048-token message studies use different meters. The later studies simulate reply latency. A modeled scheduling advantage does not establish a speedup on a parallel production runtime.
