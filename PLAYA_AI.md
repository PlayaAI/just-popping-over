# One project, two homes

How Playa AI and a builder share a project. Use the same setup for the next one.

| | Playa AI's repository | Builder's copy |
|---|---|---|
| Example | `PlayaAI/just-popping-over` | `aaazzi/just-popping-over` |
| For | The real thing: branches, pull requests, issues, tests | The builder's own lasting copy of every released version |
| Who changes it | The builder and Playa AI, through pull requests | Only the deploy script |
| Server | Always deploys from here | Never |

**The rules**

1. The builder is invited to Playa AI's repository, works on a branch there and opens a pull request. Nobody works in the copy, so the two can't drift apart.
2. GitHub runs every test on the pull request. Merging to `main` publishes it, once the tests pass there too.
3. The server fetches the tested commit by itself. Running the deploy script then copies the same commit to the builder's repository. The commit number is identical in all three places.
4. The copy is never overwritten by force. If someone did edit it, the script says so.

**Why the copy isn't a GitHub fork.** GitHub deletes private forks when the original is deleted, or when their owner loses access to it ([GitHub's rules](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/what-happens-to-forks-when-a-repository-is-deleted-or-changes-visibility)). A builder who moved on would lose their own work. An independent copy survives. The cost is that pull requests can't come from it, which is why work happens on branches in Playa AI's repository.

**A second version of the same project.** Keep it in the same repository, as an edition, when it shares the engine. This game has two: the guest version is one file of rules (`src/shared/guest.ts`) on top of the first. A fix to the engine reaches both, both are tested on every pull request, and one deploy ships both. Start a separate repository only when the two stop sharing code.

**Setting up a new project**

1. Create a private repository on PlayaAI and invite the builder with write access.
2. The builder creates an **empty** private repository of the same name. Don't use the Fork button.
3. Copy `deploy/` and `compose.yml` from here. Change `COPY_REPO`, `DIR`, `PORT` and the `popping-over` names. Pick a port nothing on the server uses.
4. Whoever deploys needs `gh auth login` for both accounts, and server login. If they can't sign in as the builder, the builder pulls their own copy.
5. Decide who owns the code and under which licence, and write it in the README. Having a copy doesn't settle that. This project is MIT, copyright Playa AI.
