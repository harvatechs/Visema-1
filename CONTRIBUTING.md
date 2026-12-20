# Contributing to Visema-1

We welcome contributions that improve model accuracy, inference efficiency, accessibility tooling, tests, and documentation while upholding our [Code of Conduct](CODE_OF_CONDUCT.md) and [Ethical Use Policy](ETHICS.md).

## Development Setup

Use Python 3.11 in an isolated virtual environment:

```sh
python -m venv .venv
# Activate the environment, then install editable with dependencies
python -m pip install -r requirements-lock.txt
python -m pip install -e .
```

## Running Tests

Run the unit test suite from the repository root:

```sh
python -m unittest discover -s tests -v
```

All tests in `tests/` run without private weights, datasets, or network access.

## Pre-Release Verification

Before submitting a release or major structural change:

1. Build the source distribution and wheel:
   ```sh
   uv build
   ```
2. Verify archive integrity, path hygiene, and metadata:
   ```sh
   python tools/check_release.py
   ```
3. Ensure no runtime weights, personal paths, datasets, or media files are committed inside the source tree.
