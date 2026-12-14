"""Business modules of the modular monolith.

Each subpackage is a bounded context that owns its tables and exposes behaviour through
``services`` (writes), ``selectors`` (reads) and ``api`` (HTTP). Each app's ``tests`` and its
``services``/``selectors`` layout are the ownership map; the dependency rules are
``api -> services -> selectors -> models``, one way only.
"""
