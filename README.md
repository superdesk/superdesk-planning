.
# Superdesk Planning
[![Build Status](https://travis-ci.org/superdesk/superdesk-planning.svg?branch=master)](https://travis-ci.org/superdesk/superdesk-planning)
[![Coverage Status](https://coveralls.io/repos/github/superdesk/superdesk-planning/badge.svg?branch=master)](https://coveralls.io/github/superdesk/superdesk-planning?branch=master)

## Overview
This is a plugin for [superdesk](https://github.com/superdesk/superdesk).
It allows to ingest and manage events, to create planning within agenda, and to link coverages to them.

## Table of contents
* [Installation](#installation)
    * [Client](#install-client)
    * [Server](#install-server)
    * [Development](#install-for-development)
* [Config](#config)
    * [System](#system-config)
    * [Events](#event-config)
    * [Planning](#planning-config)
    * [Assignments](#assignments-config)
    * [Authoring](#authoring-config)
    * [Search Filters](#search-filters-config)
* [Client Config](#client-config)
    * [List item config](#list-item-config)
* [Slack Integration](#slack-integration)
* [Celery Tasks](#celery-tasks)
    * [Expire Items](#celery-tasks-expire-items)
    * [Delete Spiked](#celery-tasks-delete-spiked)
    * [Delete Assignments](#celery-tasks-delete-assignments)
* [Testing](#running-tests)
    * [Client](#tests-client)
    * [Server](#tests-server)


## Installation
In order for Superdesk to expose the Planning module, you must configure it in both the client and server config files.

### Install Client
Add the dependency to your instance of superdesk.
In `superdesk/client/package.json` add `superdesk-planning` to the dependencies
(replacing `#a79d428` with the specific commit you require):
```js
"dependencies": {
    ....,
    "superdesk-planning": "superdesk/superdesk-planning#a79d428"
}
```

Don't forget to add planning to your superdesk config in `superdesk/client/superdesk.config.js`, and
to enable the planning feature:
```js
apps: [
    ....,
    'superdesk-planning'
],
features: {
    ....,
    planning: true
},
workspace: {
    ....,
    planning: true,
    assignments: true
}
```

If you have `importApps` in your superdesk config, you should also add planning to this list:
```js
importApps: [
    ....,
    'superdesk-planning'
]
```

This will import the `superdesk-planning` node module and load the `superdesk.planning` angular module in the main angular application.

Finally install planning for javascript:
```
npm install
```

### Install Server
Add the dependency to your instance of superdesk.
In `superdesk/server/requirements.txt` add `superdesk-planning` to the dependencies
(replacing `@a5b14c23e` with the specific commit you require):
```
git+git://github.com/superdesk/superdesk-planning.git@a5b14c23e#egg=superdesk-planning
```

Last thing you need to configure is to add `planning` to the list of installed apps.
In `superdesk/server/settings.py` add the following:
```python
INSTALLED_APPS.extend([
    ....,
    'planning'
])
```

Finally install planning for Python:
```
pip install -r requirements.txt
```

### Install for Development
After performing the above steps, you can enable editing of your local copy for use with development.

First you will need to clone the repo from GitHub.
In the root folder where your current superdesk folder is, run the following:
```
git clone git@github.com:superdesk/superdesk-planning.git
```

#### Client
To link this package into a Superdesk client, use [`npx link`](https://github.com/privatenumber/link):

```sh
cd superdesk/client
npx link /path/to/superdesk-planning
```

A fresh `npm install` in the client will restore the published version.

#### Server
Run the following to install the python module in development mode:
```
cd superdesk/server
pip install -r requirements.txt
cd ../../superdesk-planning
pip install -e .
cd ..
```

## Config
Below sections include the config options that can be defined in settings.py.

### System Config
* PLANNING_EXPIRY_MINUTES
    * Defaults to 0 - disabled
* PLANNING_DELETE_SPIKED_MINUTES
    * Defaults to 0 - disabled

### Onclusive API Config
* ONCLUSIVE_MAX_OFFSET:
    * Defaults to 10000
    * Sets a maximum for how many events can be retrieved from the API.

### Event Config
* MAX_RECURRENT_EVENTS:
    * Defaults to 200
    * Defines an upper limit to how many events can be created in a recurring series of Events.
* STREET_MAP_URL:
    * Defaults to 'https://www.google.com.au/maps/?q='
    * Defines the generated url used when clicking on a location of an Event.
* MAX_MULTI_DAY_EVENT_DURATION:
    * Defaults to 7
    * Defines the maximum number of days a single event can span.
* PLANNING_EVENT_TEMPLATES_ENABLED:
    * Defaults to False
    * Enables the ability to create templates from an existing Event, and use them for creating new Events.
* EVENT_EXPORT_BODY_TEMPLATE:
    * default: https://github.com/superdesk/superdesk-planning/blob/develop/server/planning/planning_export_templates.py#L39
    * Overrides the default event template used for event exports
* EVENT_RELATED_ITEM_SEARCH_PROVIDER_NAME:
    * Default: None
    * Required By: Event field ``related_items`` (otherwise this field will be automatically disabled)
    * Defines the name of the Search Provider to use for adding related items to an Event

### Planning Config
* LONG_EVENT_DURATION_THRESHOLD:
    * Defaults to -1 - disabled
* PLANNING_EXPORT_BODY_TEMPLATE:
    * Default: https://github.com/superdesk/superdesk-planning/blob/develop/server/planning/planning_export_templates.py#L39
    * Overrides the default event template used for planning exports
* PLANNING_DEFAULT_COVERAGE_STATUS_ON_INGEST:
    * Default: 'ncostat:int' - Coverage Planned
    * The default CV qcode for populating planning.coverage[x].news_coverage_status on ingest
* DEFAULT_CREATE_PLANNING_SERIES_WITH_EVENT_SERIES
    * Default: False
    * If true, will default to creating series of Planning items with a recurring series of Events,
* SYNC_EVENT_FIELDS_TO_PLANNING
    * Default: ""
    * Comma separated list of Planning & Coverage fields to keep in sync with the associated Event
    * Supported Fields:
      * slugline
      * internal_note
      * name
      * place (list CVs)
      * subject (list CVs, exclude items with scheme)
      * custom_vocabularies (list CVs, inside subject with scheme)
      * anpa_category (list CVs)
      * ednote
      * language (includes `languages` if multilingual is enabled)
      * definition_short (copies to Planning item's `Description Text`)
      * priority
* PLANNING_DUPLICATE_RETAIN_ASSIGNEE_DETAILS
    * Default: False (the current behavior where assignee details are removed)
    * If true, the `assigned_to` field (assignee details) is retained when duplicating planning items with coverages.
* PLANNING_DUPLICATE_RETAIN_COVERAGE_STATUS
    * Default: False (the current behavior where coverage status is reset to default)
    * If true, the `news_coverage_status` field is retained when duplicating planning items with coverages.
* PLANNING_MANUAL_NEWS_COVERAGE_STATUS
    * Default: False
    * If False, a Coverage's `news_coverage_status` will be set to Planned (`ncostat:int`) when a `Desk` is assigned to it,
      or the Coverage is added to workflow.
    * If True, a Coverage's `news_coverage_status` will only be changed when a user changes the value.

### Assignments Config
* SLACK_BOT_TOKEN
    * Defaults to ''
    * The Bot User OAuth Token for access to Slack
* PLANNING_AUTO_ASSIGN_TO_WORKFLOW
    * Defaults to false
    * Automatically assigned a coverage to workflow
* PLANNING_SEND_NOTIFICATION_FOR_SELF_ASSIGNMENT
    * Defaults to false
    * If true, sends a notification to a user on creating an assignment that is assigned to themselves
* PLANNING_JSON_ASSIGNED_INFO_EXTENDED
    * Defaults to `false`
    * If `true`, it will add to planning JSON output additional info for coverages like assigned desk name/email and assigned user name/email.
* ASSIGNMENT_MANUAL_REASSIGNMENT_ONLY
    * Default: False (preserves the current behavior where automatic user assignment occurs)
    * If true, Disables automatic user assignment for coverage, ensuring that assignments are updated only through explicit manual reassignment

### Authoring Config
* PLANNING_CHECK_FOR_ASSIGNMENT_ON_PUBLISH
    * Defaults to false
    * If true, check for unfulfilled assignments when publishing a story
* PLANNING_LINK_UPDATES_TO_COVERAGES
    * Defaults to false
    * If true, links content update to the assignment of the parent item
* PLANNING_FULFIL_ON_PUBLISH_FOR_DESKS
    * Defaults to ''
    * Desk IDs to display fulfil challenge on publish (requires PLANNING_CHECK_FOR_ASSIGNMENT_ON_PUBLISH=true)
* PLANNING_CHECK_FOR_ASSIGNMENT_ON_SEND
    * Defaults to false
    * If true, check for unfulfilled assignments when sending a story from an authoring desk to production desk
* PLANNING_ALLOWED_COVERAGE_LINK_TYPES
    * Defaults to []
    * This is an allow list of content types (text, picture etc) that can be linked to a coverage
    * If this option is not defined, or is an empty array, then all content types can be linked
    * Otherwise only the content types in the list are allowed to be linked to a coverage
    * This includes fulfilment of an Assignment
* ASSIGNMENT_LINK_DUPLICATE_CONTENT
    * Default to false
    * When duplicating content that is linked to an Assignment with multiple content enabled,
    * this setting determines whether the newly created duplicate item retains the Assignment link (if true)
    * or removes the assignment_id from the duplicate item (if false).

### Inline Coverages Form

The Event editor can show an inline "Add Coverages" form under the Event's coverages instead of the add coverage
button. It is off by default and turned on per instance in the Event content profile: Settings > Planning > Event
profile > Coverages field > "Inline Add Coverages form" (`editor.coverages.inline_form` in the `planning_types`
resource). Ticking a content type reveals its desk, user, language and status; picking a desk sets the status to
Planned unless `PLANNING_MANUAL_NEWS_COVERAGE_STATUS` is True, and a desk is required when
`PLANNING_AUTO_ASSIGN_TO_WORKFLOW` is True.

### Search Filters Config

The search filters in the Planning module can be configured using the `planning_types` resource, using a document
with an `_id` of `advanced_search`.

Managing this config is currently not available from the front-end, but instead can be managed using the
`data/planning_types.json` file in the application github repo.

Extract of an example `data/planning_types.json` file:
```json
{
    "_id": "advanced_search",
    "name": "advanced_search",
    "init_version": 1,
    "schema": {},
    "editor": {
        "event": {
            "full_text": {
                "enabled": true,
                "index": 1,
                "group": "common",
                "search_enabled": false,
                "filter_enabled": true
            }
        },
        "planning": {
            "slugline": {
                "enabled": true,
                "index": 1,
                "group": "common",
                "search_enabled": true,
                "filter_enabled": true
            }
        },
        "combined": {
            "anpa_category": {
                "enabled": true,
                "index": 2,
                "group": "vocabularies",
                "search_enabled": true,
                "filter_enabled": true
            }
        },
        "assignments": {
            "user": {
                "enabled": true,
                "index": 8,
                "group": "planning"
            }
        }
    }
}
```

#### Field Attributes
Each field defined in the config have the following attributes:
* `enabled`
* `index` - The position of this field in the filters panel
* `group` - The group to place this field with, can be one of:
  * `"no_group"` _(Will be placed at the top of the filters panel, without a group box)_
  * `"common"`
  * `"vocabularies"`
  * `"states"`
  * `"dates"`
  * `"events"`
  * `"planning"`
  * `"details"`
* `search_enabled` - If enabled, this field will be available in the `Advanced filters` panel
* `filter_enabled` - If enabled, this field will be available in the `Events & Planning Filters` modal

> [!NOTE]
> The group name must be one of the provided options above, custom group names are not supported.
> This is so that we can provide translations for these group names in the front-end for different user
> languages.

> [!NOTE]
> `"search_enabled"` and `"filter_enabled"` attributes are not supported for the Assignment filter config.

#### Available Filter Fields:
The following table outlines the available fields, and for which filter panel they're supported in.

| Field                             | Events  | Planning | Combined | Assignments |
|-----------------------------------|:-------:|:--------:|:--------:|:-----------:|
| full_text                         | &check; | &check;  | &check;  |             |
| name                              | &check; | &check;  | &check;  |             |
| slugline                          | &check; | &check;  | &check;  |   &check;   |
| langauge                          | &check; | &check;  | &check;  |   &check;   |
| anpa_category                     | &check; | &check;  | &check;  |   &check;   |
| place                             | &check; | &check;  | &check;  |             |
| subject                           | &check; | &check;  | &check;  |   &check;   |
| state                             | &check; | &check;  | &check;  |             |
| posted                            | &check; | &check;  | &check;  |             |
| spike_state                       | &check; | &check;  | &check;  |             |
| include_killed                    | &check; | &check;  | &check;  |             |
| lock_state                        | &check; | &check;  | &check;  |             |
| source                            | &check; | &check;  | &check;  |             |
| start_date                        | &check; | &check;  | &check;  |             |
| end_date                          | &check; | &check;  | &check;  |             |
| date_filter                       | &check; | &check;  | &check;  |             |
| calendars                         | &check; |          | &check;  |             |
| no_calendar_assigned              | &check; |          |          |             |
| reference                         | &check; |          | &check;  |             |
| location                          | &check; |          |          |             |
| exclude_rescheduled_and_cancelled |         | &check;  |          |             |
| agendas                           |         | &check;  | &check;  |             |
| no_agenda_assigned                |         | &check;  |          |             |
| no_coverage                       |         | &check;  |          |             |
| g2_content_type                   |         | &check;  |          |             |
| urgency                           |         | &check;  |          |             |
| coverage_assignment_status        |         | &check;  |          |             |
| ad_hoc_planning                   |         | &check;  |          |             |
| featured                          |         | &check;  |          |             |
| include_scheduled_updates         |         | &check;  |          |             |
| user                              |         |          |          |   &check;   |
| content_type                      |         |          |          |   &check;   |
| assignment_priority               |         |          |          |   &check;   |
| multiple_content                  |         |          |          |   &check;   |
| priority                          |         |          |          |   &check;   |
| genre                             |         |          |          |   &check;   |

#### Custom Vocabulary & Custom Text Filters

Custom vocabulary and custom text fields can be added to the filter panels.
This can be achieved by using the `_id` of the vocabulary you would like to add.

Example: Add a custom vocabulary with `_id` of `topics` to the Events filter panel
```json
{
    "_id": "advanced_search",
    "name": "advanced_search",
    "init_version": 1,
    "schema": {},
    "editor": {
        "event": {
            "topics": {
                "enabled": true,
                "index": 1,
                "group": "common",
                "search_enabled": true,
                "filter_enabled": true
            }
        }
    }
}
```

Example: Add a custom text field with `_id` of `sttregistrationinfo` to Assignments filter panel
```json
{
    "_id": "advanced_search",
    "name": "advanced_search",
    "init_version": 1,
    "schema": {},
    "editor": {
        "assignments": {
            "sttregistrationinfo": {
                "enabled": true,
                "index": 1,
                "group": "common"
            }
        }
    }
}
```

> [!NOTE]
> Custom text field filters is currently only supported in the Assignments filters panel.

### Development tools config

**redux-logger**

To enable, create a local storage entry called "devtools" with a value `'["redux-logger"]'`. It can be done by running the following command in the console:

    localStorage.setItem('devtools', '["redux-logger"]')


## Client Config
Unlike the sections above, these options are defined in `superdesk.config.js`, not in `settings.py`.

### List defaults
Controls what the Events, Planning and Combined lists show until the user selects something else:

```js
planning_default_view: 'COMBINED',
planning_default_start_date: 'today',
planning_default_interval: 'WEEK',
```

* `planning_default_view` is `COMBINED` (the default), `EVENTS` or `PLANNING`.
* `planning_default_start_date` is `today` (the default) or `tomorrow`.
* `planning_default_interval` is `DAY`, `WEEK` (the default) or `MONTH`.

The date and interval are not applied to saved filters that define their own dates.

### List item config
Controls which fields are rendered on Event, Planning and Assignment list rows, and on the entity cards that represent linked items inside item previews. Everything lives under the `planning` key:

```js
planning: {
    event_list_item: {firstLine: [...], secondLine: [...]},
    planning_list_item: {firstLine: [...], secondLine: [...]},
    assignment_list_item: {firstLine: [...], secondLine: [...]},
}
```

`firstLine` and `secondLine` are arrays of field configs:

```js
{fieldId: 'slugline'}
{fieldId: 'event_datetime', position: 'end'}
{fieldId: 'anpa_category', fieldOptions: {hideLabel: true}}
{fieldId: 'vocabulary', fieldOptions: {vocabularyId: 'event_type', hideVocabularyName: true}}
```

* `fieldId` is required.
* `position` is either `start` (the default) or `end`. Fields marked `end` are pushed to the opposite side of the line.
* `fieldOptions` is field specific. `anpa_category` and `priority` accept `hideLabel`, `vocabulary` requires `vocabularyId` and accepts `hideVocabularyName`.

Omitting a block falls back to the built-in defaults in `client/config.ts`.

`assignmentsList` is a deprecated older format for the assignments list, superseded by `planning.assignment_list_item`.

#### View variants
`event_list_item` and `planning_list_item` accept two optional blocks alongside `firstLine` and `secondLine`:

* `compact_view` is used by the "Compact list" view option, which only appears in the view menu when this block is configured. Only its `firstLine` is rendered, the second line is always empty.
* `card_view` is used by the cards that represent linked items inside Event, Planning and Assignment previews, for example the related Event shown on a Planning item and vice versa. A configured `card_view` fully describes the card, so an omitted `firstLine` or `secondLine` renders nothing rather than falling back to the list config. Cards never render the item type icon, and `related_events` / `related_plannings` are ignored inside a card so that cards cannot nest.

`assignment_list_item` has no view variants.

```js
planning_list_item: {
    firstLine: [
        {fieldId: 'anpa_category', fieldOptions: {hideLabel: true}},
        {fieldId: 'slugline'},
        {fieldId: 'coverages', position: 'end'},
    ],
    secondLine: [
        {fieldId: 'state'},
        {fieldId: 'internalnote'},
        {fieldId: 'related_events', position: 'end'},
    ],
    card_view: {
        firstLine: [
            {fieldId: 'slugline'},
            {fieldId: 'coverages', position: 'end'},
        ],
        secondLine: [
            {fieldId: 'state'},
        ],
    },
},
```

#### Available field ids
Events and Planning items, registered in `client/components/fields/index.tsx`:

`name`, `slugline`, `headline`, `description`, `definition_short`, `internalnote`, `state`, `event_datetime`, `related_events`, `related_plannings`, `urgency`, `priority`, `calendars`, `location`, `files`, `featured`, `agendas`, `coverages`, `reference`, `vocabulary`, `anpa_category`

Not every field is meaningful for both item types. `calendars` and `related_plannings` apply to Events, while `agendas`, `coverages` and `related_events` apply to Planning items. An id that is not registered is skipped silently.

Assignments use a separate set, defined in `client/components/Assignments/AssignmentItem/fields/index.ts`:

`accepted`, `content`, `description_text`, `desk`, `due_date`, `genre`, `headline`, `internal`, `name`, `priority`, `slugline`, `state`, `language`, `anpa_category`, `vocabulary`


## Slack Integration
There are a couple of steps to take to enable slack for assignment notifications.

* Add `features.slackNotifications: 1` to your superdesk.config.js file
* Configure a SLACK_BOT_TOKEN in your settings.py
* Add `slackclient==1.0.9` to your requirements.txt file, and install using pip
* Configure slack channel/user names in the Superdesk UI
    * `SLACK CHANNEL NAME` in the `General` tab for a desk
    * `SLACK USERNAME` in the `Overview` of each user

## Celery Tasks
The following are celery tasks configured to perform periodic tasks specific to Planning.

### Celery Tasks: Expire Items
There is a Celery Task to expire items after a configured amount of time.

In your settings.py, configure CELERY_TASK_ROUTES, CELERY_BEAT_SCHEDULE
and PLANNING_EXPIRY_MINUTES:
```
CELERY_TASK_ROUTES['planning.flag_expired'] = {
    'queue': celery_queue('expiry'),
    'routing_key': 'expiry.planning'
}

CELERY_BEAT_SCHEDULE['planning:expiry'] = {
    'task': 'planning.flag_expired',
    'schedule': crontab(minute='0')
}

PLANNING_EXPIRY_MINUTES = 4320 # default is 0
```

The above example config will run the Celery Task once every hour,
flagging items as expired after 3 days from the scheduled date.

If PLANNING_EXPIRY_MINUTES = 0, then no item will be flagged as expired (effectively disabling this feature)

There is also a manage.py command so that you can manually run this task.
```
python manage.py planning:flag_expired
```

### Celery Tasks: Delete Spiked
This is a Celery Task to delete spiked planning items, associated assignments and events after a configured amount of time.
Settings are very similar to "planning:flag_expired" task

In your settings.py, configure this task as follows using the variable PLANNING_DELETE_SPIKED_MINUTES:
```
CELERY_TASK_ROUTES['planning.delete_spiked'] = {
    'queue': celery_queue(''),
    'routing_key': 'delete.planning'
}

CELERY_BEAT_SCHEDULE['planning:delete'] = {
    'task': 'planning.delete_spiked',
    'schedule': crontab(minute='0')
}

PLANNING_DELETE_SPIKED_MINUTES = 4320 # default is 0
```

The above example config will run the Celery Task once every hour,
deleting spiked items after 3 days from the scheduled date.

If PLANNING_EXPIRY_MINUTES = 0, then no item will be deleted

There is also a manage.py command so that you can manually run this task.
```
python manage.py planning:delete_spiked
```

### Celery Tasks: Delete Assignments
This is a Celery Task to delete Assignments that have been marked by the system to be removed.
This can happen when the Coverage is cancelled but the Assignemnt or content item is currently locked.
This task will later on attempt to remove the Assignment once it is unlocked by the user.

The following is the default config if one is not defined:
```
CELERY_TASK_ROUTES['planning.delete_assignments'] = {
    'queue': celery_queue('expiry'),
    'routing_key': 'expiry.delete_assignments'
}

CELERY_BEAT_SCHEDULE['lanning:delete_assignments'] = {
    'task': 'planning.delete_assignments',
    'schedule': crontab(seconds=60)
}
```

## Running Tests

To run the same tests that is used in Travis, run the following:
```
cd superdesk-planning
make test
```

Or you can run them individually as below.

### Tests: Client
Code Style
```
cd superdesk-planning
npm run hint
```

Unit Tests
```
cd superdesk-planning
npm test
```

Run tests with verbose output
```
cd superdesk-planning
npm test --reporter=verbose
```

Run tests for specific files
```
cd superdesk-planning
npm test --file=AddToPlanningController
cd ..
```

Combine options (verbose + specific file)
```
cd superdesk-planning
npm test --reporter=verbose --file=AddToPlanningController
```

Debug tests in Chrome browser
```
cd superdesk-planning
npm run debug_unit_tests
```

### Tests: Server

Code Style
```
cd superdesk-planning/server
flake8
cd ../..
```

Unit Tests
```
cd superdesk-planning/server
nosetests -v
cd ../..
```

Behaviour Tests
```
cd superdesk-planning/server
behave
cd ../..
```
