Feature: Assignments
    Background: Initial setup
        Given the "validators"
        """
        [
        {
            "schema": {},
            "type": "text",
            "act": "publish",
            "_id": "publish_text"
        },
        {
            "_id": "publish_composite",
            "act": "publish",
            "type": "composite",
            "schema": {}
        }
        ]
        """
        And "users"
        """
        [{"_id": "507f191e810c19729de87034", "name":"testfoo", "email":"foo@122d.com", "username":"johnfoo"}]
        """
        When we post to "desks"
        """
        [{"name": "Sports", "content_expiry": 60, "members": [{"user": "#CONTEXT_USER_ID#"}]}]
        """
        Then we get OK response
        And we store "SPORTS_DESK_ID" with value "#desks._id#" to context

    @auth
    Scenario: Empty planning list
        Given empty "assignments"
        When we get "/assignments"
        Then we get list with 0 items


    @auth
    @notification
    Scenario: Assignments are created in draft when coverage is in draft status
        Given empty "assignments"
        Given empty "assignments_history"
        When we post to "assignments"
        """
        [
          {
            "assigned_to": {
              "user": "1234",
              "desk": "1234"
            }
          }
        ]
        """
        Then we get error 405
        When we post to "/planning"
        """
        [
            {
                "item_class": "item class value",
                "description_text": "test description",
                "headline": "test headline",
                "slugline": "test slugline",
                "planning_date": "2016-01-02"
            }
        ]
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [
                {
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline",
                        "g2_content_type" : "text"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "coverage_provider": {
                            "qcode": "stringer",
                            "name": "Stringer"
                        }
                    },
                    "workflow_status": "draft",
                    "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"}
                }
            ]
        }
        """
        Then we get OK response
        Then we store coverage id in "firstcoverage" from coverage 0
        Then we store assignment id in "firstassignment" from coverage 0
        When we get "/planning/#planning._id#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#planning._id#",
            "item_class": "item class value",
            "description_text": "test description",
            "headline": "test headline",
            "slugline": "test slugline",
            "coverages": [
                {
                  "assigned_to": {
                    "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                    "desk": "#desks._id#",
                    "priority": 2,
                    "state": "draft",
                    "user": "#CONTEXT_USER_ID#"
                  },
                  "coverage_id": "#firstcoverage#",
                  "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "g2_content_type": "text",
                    "headline": "test headline",
                    "slugline": "test slugline"
                  },
                  "workflow_status": "draft"
                }
            ]
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "type": "assignment",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "headline": "test headline",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                "state": "draft"
            },
            "description_text": "test description"
        }
        """
        When we get "/assignments_history"
        Then we get list with 1 items
        """
        {"_items": [
            {
                "item_id": "#firstassignment#",
                "operation": "create"
            }
        ]}
        """
        And we get notifications
        """
        [{
            "event": "planning:updated",
            "extra": {"item": "#planning._id#"}
        }]
        """

    @auth
    @notification
    Scenario: Assignments move from draft to assigned when coverage is made active
        Given empty "assignments"
        Given empty "assignments_history"
        When we post to "assignments"
        """
        [
          {
            "assigned_to": {
              "user": "1234",
              "desk": "1234"
            }
          }
        ]
        """
        Then we get error 405
        When we post to "/planning"
        """
        [
            {
                "item_class": "item class value",
                "description_text": "test description",
                "headline": "test headline",
                "slugline": "test slugline",
                "planning_date": "2016-01-02"
            }
        ]
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [
                {
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline",
                        "g2_content_type" : "text"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "coverage_provider": {
                            "qcode": "stringer",
                            "name": "Stringer"}
                    },
                    "workflow_status": "draft",
                    "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"}
                }
            ]
        }
        """
        Then we get OK response
        Then we store coverage id in "firstcoverage" from coverage 0
        Then we store assignment id in "firstassignment" from coverage 0
        When we get "/planning/#planning._id#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#planning._id#",
            "item_class": "item class value",
            "description_text": "test description",
            "headline": "test headline",
            "slugline": "test slugline",
            "coverages": [
                {
                    "coverage_id": "#firstcoverage#",
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "assignment_id": "#firstassignment#",
                        "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                        "state": "draft"
                    }
                }
            ]
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "type": "assignment",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "headline": "test headline",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                "state": "draft"
            },
            "description_text": "test description"
        }
        """
        When we get "/assignments_history"
        Then we get list with 1 items
        """
        {"_items": [
            {
                "item_id": "#firstassignment#",
                "operation": "create"
            }
        ]}
        """
        And we get notifications
        """
        [{
            "event": "planning:updated",
            "extra": {"item": "#planning._id#"}
        }]
        """
        When we reset notifications
        When we patch "/planning/#planning._id#"
        """
        {
            "description_text": "second test description",
            "coverages": [
                {
                    "coverage_id": "#firstcoverage#",
                    "workflow_status": "active",
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "assignment_id": "#firstassignment#",
                        "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                        "state": "draft"
                    },
                    "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"}
                }
            ]
        }
        """
        Then we get OK response
        Then we store coverage id in "firstcoverage" from coverage 0
        Then we store assignment id in "firstassignment" from coverage 0
        When we get "/planning/#planning._id#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#planning._id#",
            "item_class": "item class value",
            "description_text": "second test description",
            "headline": "test headline",
            "slugline": "test slugline",
            "coverages": [
                {
                    "coverage_id": "#firstcoverage#",
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "assignment_id": "#firstassignment#",
                        "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                        "state": "assigned"
                    }
                }
            ]
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "headline": "test headline",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                "state": "assigned"
            },
            "description_text": "second test description"
        }
        """
        When we get "/assignments_history"
        Then we get list with 2 items
        """
        {"_items": [
            {
                "item_id": "#firstassignment#",
                "operation": "create"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "add_to_workflow"
            }
        ]}
        """
        And we get notifications
        """
        [{
            "event": "planning:updated",
            "extra": {"item": "#planning._id#"}
        }]
        """
        When we reset notifications
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "coverage_provider": {"qcode":"agencies", "name": "Agencies"}
            }
        }
        """
        Then we get OK response
        And we get notifications
        """
        [{
            "event": "assignments:updated",
            "extra": {
                "item": "#firstassignment#",
                "coverage": "#firstcoverage#",
                "planning": "#planning._id#",
                "assignment_state": "assigned",
                "assigned_user": "#CONTEXT_USER_ID#",
                "assigned_desk": "#desks._id#",
                "lock_user": null,
                "user": "#CONTEXT_USER_ID#",
                "original_assigned_desk": "#desks._id#",
                "original_assigned_user": "#CONTEXT_USER_ID#"
            }
        }]
        """
        When we reset notifications
        Given empty "activity"
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "507f191e810c19729de87034",
                "coverage_provider": {"qcode": "agencies", "name": "Agencies"}
            }
        }
        """
        Then we get OK response
        When we get "/activity"
        Then we get existing resource
        """
        {"_items": [
            {
                "message": "{{coverage_type}} coverage \"{{slugline}}\" has been reassigned to you on desk ({{desk}})"
            }
        ]}
        """

    @auth
    @notification
    Scenario: Assignments are created via coverages
        Given empty "assignments"
        Given empty "assignments_history"
        When we post to "assignments"
        """
        [
          {
            "assigned_to": {
              "user": "1234",
              "desk": "1234"
            }
          }
        ]
        """
        Then we get error 405
        When we post to "/planning"
        """
        [
            {
                "item_class": "item class value",
                "description_text": "test description",
                "headline": "test headline",
                "slugline": "test slugline",
                "planning_date": "2016-01-02"
            }
        ]
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [
                {
                    "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline",
                        "g2_content_type" : "text"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "coverage_provider": {
                            "qcode": "stringer",
                            "name": "Stringer"}
                    },
                    "workflow_status": "active"
                }
            ]
        }
        """
        Then we get OK response
        Then we store coverage id in "firstcoverage" from coverage 0
        Then we store assignment id in "firstassignment" from coverage 0
        When we get "/planning/#planning._id#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#planning._id#",
            "item_class": "item class value",
            "description_text": "test description",
            "headline": "test headline",
            "slugline": "test slugline",
            "coverages": [
                {
                    "coverage_id": "#firstcoverage#",
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "assignment_id": "#firstassignment#",
                        "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                        "state": "assigned"
                    }
                }
            ]
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "headline": "test headline",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                "state": "assigned"
            },
            "description_text": "test description"
        }
        """
        When we get "/assignments_history"
        Then we get list with 1 items
        """
        {"_items": [
            {
                "item_id": "#firstassignment#",
                "operation": "create"
            }
        ]}
        """
        And we get notifications
        """
        [{
            "event": "assignments:created",
            "extra": {
                "item": "#firstassignment#",
                "coverage": "#firstcoverage#",
                "planning": "#planning._id#",
                "assignment_state": "assigned",
                "assigned_user": "#CONTEXT_USER_ID#",
                "assigned_desk": "#desks._id#",
                "lock_user": null,
                "user": "#CONTEXT_USER_ID#",
                "original_assigned_desk": null,
                "original_assigned_user": null
            }
        },
        {
            "event": "planning:updated",
            "extra": {"item": "#planning._id#"}
        }]
        """
        When we reset notifications
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "coverage_provider": {"qcode":"agencies", "name": "Agencies"}
            }
        }
        """
        Then we get OK response
        And we get notifications
        """
        [{
            "event": "assignments:updated",
            "extra": {
                "item": "#firstassignment#",
                "coverage": "#firstcoverage#",
                "planning": "#planning._id#",
                "assignment_state": "assigned",
                "assigned_user": "#CONTEXT_USER_ID#",
                "assigned_desk": "#desks._id#",
                "lock_user": null,
                "user": "#CONTEXT_USER_ID#",
                "original_assigned_desk": "#desks._id#",
                "original_assigned_user": "#CONTEXT_USER_ID#"
            }
        }]
        """
        When we reset notifications
        Given empty "activity"
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "507f191e810c19729de87034",
                "coverage_provider": {"qcode": "agencies", "name": "Agencies"}
            }
        }
        """
        Then we get OK response
        When we get "/activity"
        Then we get existing resource
        """
        {"_items": [
            {
                "message": "{{coverage_type}} coverage \"{{slugline}}\" has been reassigned to you on desk ({{desk}})"
            }
        ]}
        """

    @auth
    Scenario: Assignment update syncs coverage assigned_to
        Given empty "assignments"
        Given "desks"
        """
        [
            {"name": "Desk 1", "members": [{"user": "#CONTEXT_USER_ID#"}]},
            {"name": "Desk 2", "members": [{"user": "#CONTEXT_USER_ID#"}]}
        ]
        """
        When we post to "/planning"
        """
        [
            {
                "item_class": "item class value",
                "description_text": "test description",
                "headline": "test headline",
                "slugline": "test slugline",
                "planning_date": "2016-01-02",
                "coverages": [
                    {
                        "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                        "planning": {
                            "ednote": "test coverage",
                            "headline": "test headline",
                            "slugline": "test slugline",
                            "g2_content_type": "text"
                        },
                        "assigned_to": {
                            "desk": "#desks_0._id#",
                            "user": "#CONTEXT_USER_ID#"
                        },
                        "workflow_status": "active"
                    }
                ]
            }
        ]
        """
        Then we get OK response
        Then we store coverage id in "coverage" from coverage 0
        Then we store assignment id in "assignment" from coverage 0
        When we patch "/assignments/#assignment#"
        """
        {
            "assigned_to": {
                "desk": "#desks_1._id#",
                "user": "#CONTEXT_USER_ID#",
                "coverage_provider": {"qcode": "agencies", "name": "Agencies"}
            }
        }
        """
        Then we get OK response
        When we get "/planning/#planning._id#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#planning._id#",
            "coverages": [
                {
                    "coverage_id": "#coverage#",
                    "assigned_to": {
                        "assignment_id": "#assignment#",
                        "desk": "#desks_1._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "coverage_provider": {"name": "Agencies", "qcode": "agencies"}
                    }
                }
            ]
        }
        """

    @auth
    @notification
    Scenario: Notification is sent when coverage is reassigned to another desk and user
        Given empty "assignments"
        Given empty "assignments_history"
        When we post to "users"
        """
        {"username": "assignment_reassign_user", "email": "assignment_reassign_user@example.com", "is_active": true, "sign_off": "abc"}
        """
        Then we get OK response
        Then we store "seconduser" with value "#users._id#" to context
        Given "desks"
        """
        [
            {"name": "Desk 1", "members": [{"user": "#CONTEXT_USER_ID#"}]},
            {"name": "Desk 2", "members": [{"user": "#seconduser#"}]}
        ]
        """
        When we post to "/planning"
        """
        [
            {
                "item_class": "item class value",
                "description_text": "test description",
                "headline": "test headline",
                "slugline": "test slugline",
                "planning_date": "2016-01-02",
                "coverages": [
                    {
                        "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                        "planning": {
                            "ednote": "test coverage",
                            "headline": "test headline",
                            "slugline": "test slugline",
                            "g2_content_type": "text"
                        },
                        "assigned_to": {
                            "desk": "#desks_0._id#",
                            "user": "#CONTEXT_USER_ID#"
                        },
                        "workflow_status": "active"
                    }
                ]
            }
        ]
        """
        Then we get OK response
        Then we store coverage id in "coverage" from coverage 0
        Then we store assignment id in "assignment" from coverage 0

        # Verify initial assignment
        When we get "/assignments/#assignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#assignment#",
            "assigned_to": {
                "desk": "#desks_0._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "assigned"
            }
        }
        """

        # Reassign to new desk and user
        When we reset notifications
        When we patch "/assignments/#assignment#"
        """
        {
            "assigned_to": {
                "desk": "#desks_1._id#",
                "user": "#seconduser#"
            }
        }
        """
        Then we get OK response

        # Verify notifications
        And we get notifications
        """
        [
            {
                "event": "assignments:updated",
                "extra": {
                    "item": "#assignment#",
                    "assignment_state": "assigned",
                    "assigned_user": "#seconduser#",
                    "assigned_desk": "#desks_1._id#",
                    "original_assigned_desk": "#desks_0._id#",
                    "original_assigned_user": "#CONTEXT_USER_ID#"
                }
            }
        ]
        """

    @auth
    @vocabularies
    @notification
    Scenario: Assignee changes as the author of content changes
        Given empty "assignments_history"
        When we post to "/archive"
        """
        [{
            "type": "text",
            "headline": "test headline",
            "slugline": "test slugline",
            "task": {
                "desk": "#desks._id#",
                "stage": "#desks.incoming_stage#"
            }
        }]
        """
        When we post to "/planning"
        """
        [{
            "item_class": "item class value",
            "slugline": "test slugline",
            "planning_date": "2016-01-02"
        }]
        """
        Then we get OK response
        When we reset notifications
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [{
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "slugline": "test slugline"
                },
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": "#CONTEXT_USER_ID#"
                },
                "workflow_status": "active"
            }]
        }
        """
        Then we get OK response
        Then we store coverage id in "firstcoverage" from coverage 0
        Then we store assignment id in "firstassignment" from coverage 0
        And we get notifications
        """
        [{
            "event": "assignments:created",
            "extra": {
                "item": "#firstassignment#",
                "coverage": "#firstcoverage#",
                "planning": "#planning._id#",
                "assignment_state": "assigned",
                "assigned_user": "#CONTEXT_USER_ID#",
                "assigned_desk": "#desks._id#",
                "lock_user": null,
                "user": "#CONTEXT_USER_ID#",
                "original_assigned_desk": null,
                "original_assigned_user": null
            }
        }]
        """
        Then we store assignment id in "firstassignment" from coverage 0
        When we patch "/archive/#archive._id#"
        """
        {"headline": "test headline 2"}
        """
        Then we get OK response
        When we reset notifications
        When we post to "assignments/link"
        """
        [{
            "assignment_id": "#firstassignment#",
            "item_id": "#archive._id#",
            "reassign": true
        }]
        """
        Then we get OK response
        And we get notifications
        """
        [{
            "event": "assignments:updated",
            "extra": {
                "item": "#firstassignment#",
                "coverage": "#firstcoverage#",
                "planning": "#planning._id#",
                "assignment_state": "in_progress",
                "assigned_user": "#CONTEXT_USER_ID#",
                "assigned_desk": "#desks._id#",
                "lock_user": null,
                "user": "#CONTEXT_USER_ID#",
                "original_assigned_desk": "#desks._id#",
                "original_assigned_user": "#CONTEXT_USER_ID#"
            }
        }]
        """
        When we get "/archive/#archive._id#"
        Then we get existing resource
        """
        {
            "assignment_id": "#firstassignment#"
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "in_progress"
            }
        }
        """
        When we switch user
        When we patch "/archive/#archive._id#"
        """
        { "slugline": "I'm changing the user" }
        """
        Then we get OK response
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#USERS_ID#",
                "state": "in_progress"
            }
        }
        """
        When we get "/assignments_history"
        Then we get list with 4 items
        """
        {"_items": [
            {
                "item_id": "#firstassignment#",
                "operation": "create"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "content_link"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "reassigned"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "reassigned"
            }
        ]}
        """

    @auth
    @vocabularies
    Scenario: Desk re-assignment not allowed if assignment is in progress or submitted
        When we post to "/archive"
        """
        [{
            "type": "text",
            "headline": "test headline",
            "slugline": "test slugline",
            "task": {
                "desk": "#desks._id#",
                "stage": "#desks.incoming_stage#"
            }
        }]
        """
        When we post to "/planning"
        """
        [{
            "item_class": "item class value",
            "slugline": "test slugline",
            "planning_date": "2016-01-02"
        }]
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [{
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "slugline": "test slugline"
                },
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": "#CONTEXT_USER_ID#"
                },
                "workflow_status": "active"
            }]
        }
        """
        Then we get OK response
        Then we store assignment id in "firstassignment" from coverage 0
        When we post to "assignments/link"
        """
        [{
            "assignment_id": "#firstassignment#",
            "item_id": "#archive._id#",
            "reassign": true
        }]
        """
        Then we get OK response
        When we get "/archive/#archive._id#"
        Then we get existing resource
        """
        {
            "assignment_id": "#firstassignment#"
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "in_progress"
            }
        }
        """
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "desk": "Sports Desk",
                "user": "507f191e810c19729de87034"
            }
        }
        """
        Then we get error 400
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "desk": "#desks._id#",
                "state": "submitted"
            }
        }
        """
        Then we get OK response
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "desk": "Sports Desk",
                "user": "507f191e810c19729de87034"
            }
        }
        """
        Then we get error 400


    @auth
    @vocabularies
    Scenario: User re-assignment of submitted assignment moves to in_progress
        When we post to "/archive"
        """
        [{
            "type": "text",
            "headline": "test headline",
            "slugline": "test slugline",
            "task": {
                "desk": "#desks._id#",
                "stage": "#desks.incoming_stage#"
            }
        }]
        """
        When we post to "/planning"
        """
        [{
            "item_class": "item class value",
            "slugline": "test slugline",
            "planning_date": "2016-01-02"
        }]
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [{
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "slugline": "test slugline"
                },
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": "#CONTEXT_USER_ID#"
                },
                "workflow_status": "active"
            }]
        }
        """
        Then we get OK response
        Then we store assignment id in "firstassignment" from coverage 0
        When we post to "assignments/link"
        """
        [{
            "assignment_id": "#firstassignment#",
            "item_id": "#archive._id#",
            "reassign": true
        }]
        """
        Then we get OK response
        When we get "/archive/#archive._id#"
        Then we get existing resource
        """
        {
            "assignment_id": "#firstassignment#"
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "in_progress"
            }
        }
        """
        When we post to "/desks" with "FINANCE_DESK_ID" and success
        """
        [{"name": "Finance", "desk_type": "production" }]
        """
        And we switch user
        And we post to "/archive/#archive._id#/move"
        """
        [{"task": {"desk": "#desks._id#", "stage": "#desks.incoming_stage#"}}]
        """
        Then we get OK response
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": null,
                "state": "submitted"
            }
        }
        """
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#"
            }
        }
        """
        Then we get OK response
        When we get "/assignments_history"
        Then we get list with 5 items
        """
        {"_items": [
            {
                "item_id": "#firstassignment#",
                "operation": "create"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "content_link"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "submitted"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "reassigned"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "reassigned"
            }
        ]}
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "in_progress"
            }
        }
        """

    @auth
    @vocabularies
    Scenario: Sending an archive item to another desk changes desk assignment of assignment
        When we post to "/archive"
        """
        [{
            "type": "text",
            "headline": "test headline",
            "slugline": "test slugline",
            "task": {
                "desk": "#desks._id#",
                "stage": "#desks.incoming_stage#"
            }
        }]
        """
        When we post to "/planning"
        """
        [{
            "item_class": "item class value",
            "slugline": "test slugline",
            "planning_date": "2016-01-02"
        }]
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [{
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "slugline": "test slugline"
                },
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": "#CONTEXT_USER_ID#"
                },
                "workflow_status": "active"
            }]
        }
        """
        Then we get OK response
        Then we store assignment id in "firstassignment" from coverage 0
        When we post to "assignments/link"
        """
        [{
            "assignment_id": "#firstassignment#",
            "item_id": "#archive._id#",
            "reassign": true
        }]
        """
        Then we get OK response
        When we get "/archive/#archive._id#"
        Then we get existing resource
        """
        {
            "assignment_id": "#firstassignment#"
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "in_progress"
            }
        }
        """
        When we post to "/desks" with "FINANCE_DESK_ID" and success
        """
        [{"name": "Finance", "desk_type": "production" }]
        """
        And we switch user
        And we post to "/archive/#archive._id#/move"
        """
        [{"task": {"desk": "#desks._id#", "stage": "#desks.incoming_stage#"}}]
        """
        Then we get OK response
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": null,
                "state": "submitted"
            }
        }
        """
        When we get "/assignments_history"
        Then we get list with 4 items
        """
        {"_items": [
            {
                "item_id": "#firstassignment#",
                "operation": "create"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "content_link"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "submitted"
            },
            {
                "item_id": "#firstassignment#",
                "operation": "reassigned"
            }
        ]}
        """

    @auth
    @vocabularies
    Scenario: Publishing an archive item changes assignment status to complete
        Given the "validators"
        """
          [
          {
              "schema": {},
              "type": "text",
              "act": "publish",
              "_id": "publish_text"
          },
          {
              "_id": "publish_composite",
              "act": "publish",
              "type": "composite",
              "schema": {}
          }
          ]
        """
        When we post to "/archive" with success
        """
        [{"type": "text", "headline": "test", "state": "fetched",
        "task": {"desk": "#desks._id#", "stage": "#desks.incoming_stage#", "user": "#CONTEXT_USER_ID#"},
        "subject":[{"qcode": "17004000", "name": "Statistics"}],
        "slugline": "test",
        "body_html": "Test Document body",
        "dateline": {
          "located" : {
              "country" : "Afghanistan",
              "tz" : "Asia/Kabul",
              "city" : "Mazar-e Sharif",
              "alt_name" : "",
              "country_code" : "AF",
              "city_code" : "Mazar-e Sharif",
              "dateline" : "city",
              "state" : "Balkh",
              "state_code" : "AF.30"
          },
          "text" : "MAZAR-E SHARIF, Dec 30  -",
          "source": "AAP"}
        }]
        """
        Then we get OK response
        And we get existing resource
        """
        {"_current_version": 1, "state": "fetched", "task":{"desk": "#desks._id#", "stage": "#desks.incoming_stage#"}}
        """
        When we patch "/users/#CONTEXT_USER_ID#"
        """
        {"byline": "Admin Admin"}
        """
        Then we get OK response
        When we post to "/products" with success
        """
        {
        "name":"prod-1","codes":"abc,xyz", "product_type": "both"
        }
        """
        And we post to "/subscribers" with "digital" and success
        """
        {
        "name":"Channel 1","media_type":"media", "subscriber_type": "digital", "sequence_num_settings":{"min" : 1, "max" : 10}, "email": "test@test.com",
        "products": ["#products._id#"],
        "is_active": true,
        "destinations":[{"name":"Test","format": "nitf", "delivery_type":"email","config":{"recipients":"test@test.com"}}]
        }
        """
        And we post to "/subscribers" with "wire" and success
        """
        {
        "name":"Channel 2","media_type":"media", "subscriber_type": "wire", "sequence_num_settings":{"min" : 1, "max" : 10}, "email": "test@test.com",
        "products": ["#products._id#"],
        "is_active": true,
        "destinations":[{"name":"Test","format": "nitf", "delivery_type":"email","config":{"recipients":"test@test.com"}}],
        "api_products": ["#products._id#"]
        }
        """
        When we post to "/planning"
        """
        [{
            "item_class": "item class value",
            "headline": "test headline",
            "slugline": "test slugline",
            "planning_date": "2016-01-02"
        }]
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [{
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "headline": "test headline",
                    "slugline": "test slugline"
                },
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": "#CONTEXT_USER_ID#",
                    "state": "in_progress"
                },
                "workflow_status": "active"
            }]
        }
        """
        Then we get OK response
        Then we store assignment id in "firstassignment" from coverage 0
        When we post to "assignments/link"
        """
        [{
            "assignment_id": "#firstassignment#",
            "item_id": "#archive._id#",
            "reassign": true
        }]
        """
        Then we get OK response
        When we get "/archive/#archive._id#"
        Then we get existing resource
        """
        {
            "assignment_id": "#firstassignment#"
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "headline": "test headline",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "in_progress"
            }
        }
        """
        When we publish "#archive._id#" with "publish" type and "published" state
        Then we get OK response
        And we get existing resource
        """
        {
        "_current_version": 2,
        "type": "text",
        "state": "published",
        "task":{"desk": "#desks._id#", "stage": "#desks.incoming_stage#"}
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "headline": "test headline",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "completed"
            },
            "linked_items": [
                {"_id": "#archive._id#", "_type": "published"}
            ]
        }
        """

    @auth
    @vocabularies
    @notification
    Scenario: Test notifications on assignment to desk and user then reassign to desk only
        When we post to "/planning"
        """
        [
            {
                "item_class": "item class value",
                "headline": "test headline",
                "slugline": "test slugline",
                "planning_date": "2016-01-02"
            }
        ]
        """
        Then we get OK response
        And we store "firstuser" with value "#CONTEXT_USER_ID#" to context
        When we post to "users"
        """
        {"username": "foo", "email": "foo@bar.com", "is_active": true, "sign_off": "abc"}
        """
        Then we get OK response
        And we store "seconduser" with value "#users._id#" to context
        When we patch "/desks/#desks._id#"
        """
        {"members": [{"user": "#firstuser#"}, {"user": "#seconduser#"}]}
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [
                {
                    "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline",
                        "g2_content_type" : "text"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "coverage_provider": {
                            "qcode": "stringer",
                            "name": "Stringer"}
                    },
                    "workflow_status": "active"
                }
            ]
        }
        """
        Then we get OK response
        Then we store assignment id in "firstassignment" from coverage 0
        Given empty "activity"
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "user": null
            }
        }
        """
        Then we get OK response
        When we get "/activity"
        Then we get existing resource
        """
        {
           "_items":[
              {
                 "data":{
                    "assign_type":"reassigned",
                    "desk":"Sports",
                    "slugline":"test slugline",
                    "coverage_type":"Text"
                 },
                 "resource":"assignments",
                 "user":"#CONTEXT_USER_ID#",
                 "message":"{{coverage_type}} coverage \"{{slugline}}\" has been {{assign_type}} to desk {{desk}} by {{assignor}}",
                 "name":"update",
                 "recipients":[
                    {
                       "read":false,
                       "user_id":"#seconduser#"
                    }
                 ],
                 "user_name":"test_user"
              }
           ]
        }
        """

    @auth
    @vocabularies
    @notification
    Scenario: Test notifications on assignment to desk only reassigned to a desk and user
        When we post to "/planning"
        """
        [
            {
                "item_class": "item class value",
                "headline": "test headline",
                "slugline": "test slugline",
                "planning_date": "2016-01-02"
            }
        ]
        """
        Then we get OK response
        And we store "firstuser" with value "#CONTEXT_USER_ID#" to context
        When we post to "users"
        """
        {"username": "foo", "email": "foo@bar.com", "is_active": true, "sign_off": "abc"}
        """
        Then we get OK response
        And we store "seconduser" with value "#users._id#" to context
        When we patch "/desks/#desks._id#"
        """
        {"members": [{"user": "#firstuser#"}, {"user": "#seconduser#"}]}
        """
        Then we get OK response
        Given empty "activity"
        When we patch "/planning/#planning._id#"
        """
        {
           "coverages":[
              {
                 "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                 "planning":{
                    "ednote":"test coverage, I want 250 words",
                    "headline":"test headline",
                    "slugline":"test slugline",
                    "g2_content_type":"text"
                 },
                 "assigned_to":{
                    "desk":"#desks._id#"
                 },
                 "workflow_status": "active"
              }
           ]
        }
        """
        Then we get OK response
        Then we store assignment id in "firstassignment" from coverage 0
        When we get "/activity"
        Then we get existing resource
        """
        {"_items": [
           {
                    "data" : {
                        "desk" : "Sports",
                        "coverage_type" : "Text",
                        "assign_type" : "assigned",
                        "slugline" : "test slugline"
                    },
                    "message" : "{{coverage_type}} coverage \"{{slugline}}\" has been {{assign_type}} to desk {{desk}} by {{assignor}}",
                    "name":"update",
                    "recipients":[
                       {
                          "user_id":"#seconduser#",
                          "read":false
                       }
                    ],
                    "resource":"assignments",
                    "user":"#CONTEXT_USER_ID#",
                    "user_name":"test_user"
                 }
        ]}
        """
        When we switch user
        Given empty "activity"
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "user": "#CONTEXT_USER_ID#",
                "desk":"#desks._id#"
            }
        }
        """
        Then we get OK response
        When we get "/activity"
        Then we get existing resource
        """
        {
           "_items":[
              {
                 "name":"update",
                 "recipients":[
                    {
                       "user_id":"#firstuser#",
                       "read":false
                    }
                 ],
                 "message":"{{coverage_type}} coverage \"{{slugline}}\" has been reassigned to {{assignee}} on desk ({{desk}}) by {{assignor}}",
                 "data":{
                    "slugline":"test slugline",
                    "assignee":"test-user-2",
                    "coverage_type":"Text",
                    "desk":"Sports"
                 },
                 "resource":"assignments",
                 "user":"#CONTEXT_USER_ID#",
                 "user_name":"test-user-2"
              },
              {
                 "name":"update",
                 "message":"{{coverage_type}} coverage \"{{slugline}}\" has been reassigned to {{assignee}} on desk ({{desk}}) by {{assignor}}",
                 "data" : {
                    "coverage_type" : "Text",
                    "assignor" : "test-user-2",
                    "desk" : "Sports",
                    "slugline" : "test slugline"
                 },
                 "resource":"assignments",
                 "user":"#CONTEXT_USER_ID#",
                 "user_name":"test-user-2"
              },
              {
                "recipients":[
                    {
                       "user_id":"#CONTEXT_USER_ID#",
                       "read":false
                    }
                 ],
                "message" : "You have been assigned {{coverage_type}} coverage \"{{slugline}}\" by {{assignor}}"
              }
           ]
        }
        """

    @auth
    @vocabularies
    @notification
    Scenario: Test notifications on assignment to desk and user reassigned to another desk and user
        When we post to "/planning"
        """
        [
            {
                "item_class": "item class value",
                "headline": "test headline",
                "slugline": "test slugline",
                "planning_date": "2016-01-02"
            }
        ]
        """
        Then we get OK response
        And we store "firstuser" with value "#CONTEXT_USER_ID#" to context
        When we patch "/planning/#planning._id#"
        """
        {
           "coverages":[
              {
                 "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                 "planning":{
                    "ednote":"test coverage, I want 250 words",
                    "headline":"test headline",
                    "slugline":"test slugline",
                    "g2_content_type":"text"
                 },
                 "assigned_to":{
                    "desk":"#desks._id#",
                    "user":"#firstuser#"
                 },
                 "workflow_status": "active"
              }
           ]
        }
        """
        Then we get OK response
        Then we store assignment id in "firstassignment" from coverage 0
        When we post to "users"
        """
        {"username": "foo", "email": "foo@bar.com", "is_active": true, "sign_off": "abc"}
        """
        Then we get OK response
        And we store "seconduser" with value "#users._id#" to context
        When we patch "/desks/#desks._id#"
        """
        {"members": [{"user": "#firstuser#"}, {"user": "#seconduser#"}]}
        """
        Then we get OK response
        Given empty "activity"
        When we switch user
        Then we store "thirduser" with value "#users._id#" to context
        Given empty "activity"
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "user": "#seconduser#",
                "desk":"#desks._id#"
            }
        }
        """
        Then we get OK response
        When we get "/activity"
        Then we get existing resource
        """
        {"_items": [
        {
            "name":"update",
                    "recipients":[
                       {
                          "user_id":"#firstuser#",
                          "read":false
                       }
                    ],
            "message" : "{{coverage_type}} coverage \"{{slugline}}\" has been reassigned to {{assignee}} on desk ({{desk}}) by {{assignor}}",
            "data" : {
                "coverage_type" : "Text",
                "desk" : "Sports",
                "slugline" : "test slugline",
                "assignee" : "foo"
            }
        },
        {
            "name":"update",
                    "recipients":[
                       {
                          "user_id":"#seconduser#",
                          "read":false
                       }
                    ],
            "message" : "You have been assigned {{coverage_type}} coverage \"{{slugline}}\" by {{assignor}}",
            "data" : {
                "assignor" : "test-user-2",
                "coverage_type" : "Text",
                "slugline" : "test slugline",
                "desk" : "Sports"
            }
        }
        ]}
        """

    @auth
    @vocabularies
    @notification
    Scenario: Testing notifications on assignment change between desks
        When we post to "/planning"
        """
        [
            {
                "item_class": "item class value",
                "headline": "test headline",
                "slugline": "test slugline",
                "planning_date": "2016-01-02"
            }
        ]
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
           "coverages":[
              {
                 "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                 "planning":{
                    "ednote":"test coverage, I want 250 words",
                    "headline":"test headline",
                    "slugline":"test slugline",
                    "g2_content_type":"text"
                 },
                 "assigned_to":{
                    "desk":"#desks._id#"
                 },
                 "workflow_status": "active"
              }
           ]
        }
        """
        Then we get OK response
        Then we store assignment id in "firstassignment" from coverage 0
        And we store "firstuser" with value "#CONTEXT_USER_ID#" to context
        When we post to "/desks"
        """
        [{"name": "News", "content_expiry": 60, "members": [{"user": "#CONTEXT_USER_ID#"}]}]
        """
        When we switch user
        Given empty "activity"
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "desk":"#desks._id#"
            }
        }
        """
        Then we get OK response
        When we get "/activity"
        Then we get existing resource
        """
        {"_items": [
           {
                    "name":"update",
                    "recipients":[
                       {
                          "user_id":"#firstuser#",
                          "read":false
                       }
                    ],
                    "resource":"assignments",
                    "user":"#CONTEXT_USER_ID#",
                    "user_name":"test-user-2",
                    "message" : "{{coverage_type}} coverage \"{{slugline}}\" has been submitted to desk {{desk}} from {{from_desk}}",
                    "data" : {
                        "desk" : "News",
                        "coverage_type" : "Text",
                        "slugline" : "test slugline",
                        "from_desk" : "Sports"
                    }
                 }
        ]}
        """

    @auth
    @vocabularies
    @notification
    Scenario: Test notifications on assignment change between desks and users
        When we post to "/planning"
        """
        [
            {
                "item_class": "item class value",
                "headline": "test headline",
                "slugline": "test slugline",
                "planning_date": "2016-01-02"
            }
        ]
        """
        Then we get OK response
        And we store "firstuser" with value "#CONTEXT_USER_ID#" to context
        When we patch "/planning/#planning._id#"
        """
        {
           "coverages":[
              {
                 "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                 "planning":{
                    "ednote":"test coverage, I want 250 words",
                    "headline":"test headline",
                    "slugline":"test slugline",
                    "g2_content_type":"text"
                 },
                 "assigned_to":{
                    "desk":"#desks._id#",
                    "user": "#firstuser#"
                 },
                 "workflow_status": "active"
              }
           ]
        }
        """
        Then we get OK response
        Then we store assignment id in "firstassignment" from coverage 0
        When we post to "users"
        """
        {"username": "foo", "email": "foo@bar.com", "is_active": true, "sign_off": "abc"}
        """
        Then we get OK response
        And we store "seconduser" with value "#users._id#" to context
        When we post to "/desks"
        """
        [{"name": "News", "content_expiry": 60, "members": [{"user": "#firstuser#"}, {"user": "#seconduser#"}]}]
        """
        When we switch user
        Given empty "activity"
        When we patch "/assignments/#firstassignment#"
        """
        {
            "assigned_to": {
                "desk":"#desks._id#",
                "user":"#seconduser#"
            }
        }
        """
        Then we get OK response
        When we get "/activity"
        Then we get existing resource
        """
        { "_items": [
            {
               "user_name":"test-user-2",
               "recipients" : [
                {
                    "user_id" : "#firstuser#",
                    "read" : false
                }
                ],
               "data":{
                  "assignee":"foo",
                  "old_assignee":"test_user",
                  "slugline":"test slugline",
                  "coverage_type":"Text",
                  "old_desk":"Sports",
                  "desk":"News"
               },
               "message":"{{coverage_type}} coverage \"{{slugline}}\" has been reassigned to {{assignee}} ({{desk}}) from {{old_assignee}} ({{old_desk}}) by {{assignor}}"
            },
                        {
               "user_name":"test-user-2",
               "recipients" : [
                {
                    "user_id" : "#seconduser#",
                    "read" : false
                }
                ],
               "data":{
                  "assignee":"foo",
                  "old_assignee":"test_user",
                  "slugline":"test slugline",
                  "coverage_type":"Text",
                  "old_desk":"Sports",
                  "desk":"News"
               },
               "message":"{{coverage_type}} coverage \"{{slugline}}\" has been reassigned to {{assignee}} ({{desk}}) from {{old_assignee}} ({{old_desk}}) by {{assignor}}"
            }
        ]}
        """

    @auth
    @vocabularies
    Scenario: Coverage is created in workflow if auto assign to workflow config is set
        When we set auto workflow on
        When we post to "/planning"
        """
        [{
            "item_class": "item class value",
            "slugline": "test slugline",
            "planning_date": "2016-01-02",
            "state": "scheduled",
            "coverages": [
                {
                    "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline",
                        "g2_content_type" : "text"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "coverage_provider": {
                            "qcode": "stringer",
                            "name": "Stringer"
                        }
                    },
                    "workflow_status": "draft"
                }
            ]
        }]
        """
        Then we get OK response
        When we get "/planning/#planning._id#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#planning._id#",
            "item_class": "item class value",
            "slugline": "test slugline",
            "coverages": [
                {
                  "assigned_to": {
                    "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                    "desk": "#desks._id#",
                    "priority": 2,
                    "state": "assigned",
                    "user": "#CONTEXT_USER_ID#"
                  },
                  "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "g2_content_type": "text",
                    "headline": "test headline",
                    "slugline": "test slugline"
                  },
                  "workflow_status": "active"
                }
            ]
        }
        """

    @auth
    @vocabularies
    Scenario: Coverage is put in workflow if auto assign to workflow config is set
        When we set auto workflow on
        When we post to "/planning"
        """
        [{
            "item_class": "item class value",
            "slugline": "test slugline",
            "planning_date": "2016-01-02",
            "state": "scheduled"
        }]
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [
                {
                    "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline",
                        "g2_content_type" : "text"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "coverage_provider": {
                            "qcode": "stringer",
                            "name": "Stringer"
                        }
                    },
                    "workflow_status": "draft"
                }
            ]
        }
        """
        Then we get OK response
        When we get "/planning/#planning._id#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#planning._id#",
            "item_class": "item class value",
            "slugline": "test slugline",
            "coverages": [
                {
                  "assigned_to": {
                    "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                    "desk": "#desks._id#",
                    "priority": 2,
                    "state": "assigned",
                    "user": "#CONTEXT_USER_ID#"
                  },
                  "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "g2_content_type": "text",
                    "headline": "test headline",
                    "slugline": "test slugline"
                  },
                  "workflow_status": "active"
                }
            ]
        }
        """

    @auth
    @vocabularies
    Scenario: Coverage is created not in workflow if auto assign to workflow config is set but flag overides it
        When we set auto workflow on
        When we post to "/planning"
        """
        [{
            "item_class": "item class value",
            "slugline": "test slugline",
            "planning_date": "2016-01-02",
            "coverages": [
                {
                    "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                    "planning": {
                        "ednote": "test coverage, I want 250 words",
                        "headline": "test headline",
                        "slugline": "test slugline",
                        "g2_content_type" : "text"
                    },
                    "assigned_to": {
                        "desk": "#desks._id#",
                        "user": "#CONTEXT_USER_ID#",
                        "coverage_provider": {
                            "qcode": "stringer",
                            "name": "Stringer"
                        }
                    },
                    "workflow_status": "draft"
                }
            ],
            "flags" : {
            "overide_auto_assign_to_workflow" : true}
        }]
        """
        Then we get OK response
        When we get "/planning/#planning._id#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#planning._id#",
            "item_class": "item class value",
            "slugline": "test slugline",
            "coverages": [
                {
                  "assigned_to": {
                    "coverage_provider": {"name": "Stringer", "qcode": "stringer"},
                    "desk": "#desks._id#",
                    "priority": 2,
                    "state": "draft",
                    "user": "#CONTEXT_USER_ID#"
                  },
                  "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "g2_content_type": "text",
                    "headline": "test headline",
                    "slugline": "test slugline"
                  },
                  "workflow_status": "draft"
                }
            ]
        }
        """

    @auth
    @vocabularies
    Scenario: Reassignment to In-Progress but User Restricted by Manual Config instead of null
        When we post to "/archive"
        """
        [{
            "type": "text",
            "headline": "test headline",
            "slugline": "test slugline",
            "task": {
                "desk": "#desks._id#",
                "stage": "#desks.incoming_stage#"
            }
        }]
        """
        When we post to "/planning"
        """
        [{
            "item_class": "item class value",
            "slugline": "test slugline",
            "planning_date": "2016-01-02"
        }]
        """
        Then we get OK response
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [{
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "slugline": "test slugline"
                },
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": "#CONTEXT_USER_ID#",
                    "assignor_user": "#CONTEXT_USER_ID#"
                },
                "workflow_status": "active"
            }]
        }
        """
        Then we get OK response
        Then we store assignment id in "firstassignment" from coverage 0
        When we post to "assignments/link"
        """
        [{
            "assignment_id": "#firstassignment#",
            "item_id": "#archive._id#",
            "reassign": true
        }]
        """
        Then we get OK response
        When we get "/archive/#archive._id#"
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "in_progress",
                "assignor_user": "#CONTEXT_USER_ID#"
            }
        }
        """
        When we post to "/desks" with "FINANCE_DESK_ID" and success
        """
        [{"name": "Finance", "desk_type": "production" }]
        """
        And we set config assignment manual reassignment only to True
        And we post to "/archive/#archive._id#/move"
        """
        [{"task": {"desk": "#desks._id#", "stage": "#desks.incoming_stage#"}}]
        """
        Then we get OK response
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "submitted",
                "assignor_user": "#CONTEXT_USER_ID#"
            }
        }
        """

    @auth
    @vocabularies
    @notification
    Scenario: Assignee can not changed as the author of content changes based on Manual config
        Given empty "assignments_history"
        When we post to "/archive"
        """
        [{
            "type": "text",
            "headline": "test headline",
            "slugline": "test slugline",
            "task": {
                "desk": "#desks._id#",
                "stage": "#desks.incoming_stage#"
            }
        }]
        """
        When we post to "/planning"
        """
        [{
            "item_class": "item class value",
            "slugline": "test slugline",
            "planning_date": "2016-01-02"
        }]
        """
        Then we get OK response
        When we reset notifications
        When we patch "/planning/#planning._id#"
        """
        {
            "coverages": [{
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "slugline": "test slugline"
                },
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": "#CONTEXT_USER_ID#"
                },
                "workflow_status": "active"
            }]
        }
        """
        Then we get OK response
        Then we store coverage id in "firstcoverage" from coverage 0
        Then we store assignment id in "firstassignment" from coverage 0
        And we get notifications
        """
        [{
            "event": "assignments:created",
            "extra": {
                "item": "#firstassignment#",
                "coverage": "#firstcoverage#",
                "planning": "#planning._id#",
                "assignment_state": "assigned",
                "assigned_user": "#CONTEXT_USER_ID#",
                "assigned_desk": "#desks._id#",
                "lock_user": null,
                "user": "#CONTEXT_USER_ID#",
                "original_assigned_desk": null,
                "original_assigned_user": null
            }
        }]
        """
        Then we store assignment id in "firstassignment" from coverage 0
        When we patch "/archive/#archive._id#"
        """
        {"headline": "test headline 2"}
        """
        Then we get OK response
        When we reset notifications
        When we post to "assignments/link"
        """
        [{
            "assignment_id": "#firstassignment#",
            "item_id": "#archive._id#",
            "reassign": true
        }]
        """
        Then we get OK response
        And we get notifications
        """
        [{
            "event": "assignments:updated",
            "extra": {
                "item": "#firstassignment#",
                "coverage": "#firstcoverage#",
                "planning": "#planning._id#",
                "assignment_state": "in_progress",
                "assigned_user": "#CONTEXT_USER_ID#",
                "assigned_desk": "#desks._id#",
                "lock_user": null,
                "user": "#CONTEXT_USER_ID#",
                "original_assigned_desk": "#desks._id#",
                "original_assigned_user": "#CONTEXT_USER_ID#"
            }
        }]
        """
        When we get "/archive/#archive._id#"
        Then we get existing resource
        """
        {
            "assignment_id": "#firstassignment#"
        }
        """
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "state": "in_progress"
            }
        }
        """
        When we set config assignment manual reassignment only to True
        Then we store "old_assignee_id" with value "#CONTEXT_USER_ID#" to context
        When we switch user
        When we patch "/archive/#archive._id#"
        """
        {"slugline": "I'm changing the user"}
        """
        Then we get OK response
        When we get "/assignments/#firstassignment#"
        Then we get OK response
        Then we get existing resource
        """
        {
            "_id": "#firstassignment#",
            "planning": {
                "ednote": "test coverage, I want 250 words",
                "slugline": "test slugline"
            },
            "assigned_to": {
                "desk": "#desks._id#",
                "state": "in_progress",
                "user": "#old_assignee_id#"
            }
        }
        """

    @auth
    @planning_cvs
    Scenario: Coverage assignee details copied to Assignment
        When we post to "planning"
        """
        [{
            "slugline": "test slugline",
            "planning_date": "2042-06-30",
            "coverages": [{
                "planning": {
                    "slugline": "test-cov-1",
                    "g2_content_type": "text"
                },
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": "#CONTEXT_USER_ID#",
                    "priority": 1
                },
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "workflow_status": "active"
            }, {
                "planning": {
                    "slugline": "test-cov-2",
                    "g2_content_type": "text"
                },
                "assigned_to": {
                    "desk": "#desks._id#",
                    "priority": 3,
                    "coverage_provider": {
                        "qcode": "stringer",
                        "name": "Stringer"
                    }
                },
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "workflow_status": "active"
            }]
        }]
        """
        Then we get OK response
        And we store coverage id in "COVERAGE_1_ID" from coverage 0
        And we store coverage id in "COVERAGE_2_ID" from coverage 1
        And we store assignment id in "ASSIGNMENT_1_ID" from coverage 0
        And we store assignment id in "ASSIGNMENT_2_ID" from coverage 1
        When we get "/assignments"
        Then we get list with 2 items
        """
        {"_items": [
            {
                "_id": "#ASSIGNMENT_1_ID#",
                "priority": 1,
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": "#CONTEXT_USER_ID#",
                    "coverage_provider": null
                }
            },
            {
                "_id": "#ASSIGNMENT_2_ID#",
                "priority": 3,
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": null,
                    "coverage_provider": {
                        "qcode": "stringer",
                        "name": "Stringer"
                    }
                }
            }
        ]}
        """
        When we patch "/planning/#planning._id#"
        """
        {"coverages": [{
            "coverage_id": "#COVERAGE_1_ID#",
            "planning": {
                "slugline": "test-cov-1",
                "g2_content_type": "text"
            },
            "assigned_to": {
                "assignment_id": "#ASSIGNMENT_1_ID#",
                "desk": "#desks._id#",
                "user": null,
                "coverage_provider": {
                    "qcode": "stringer",
                    "name": "Stringer"
                },
                "priority": 3
            },
            "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
            "workflow_status": "active"
        }, {
            "coverage_id": "#COVERAGE_2_ID#",
            "planning": {
                "slugline": "test-cov-2",
                "g2_content_type": "text"
            },
            "assigned_to": {
                "assignment_id": "#ASSIGNMENT_2_ID#",
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "priority": 2
            },
            "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
            "workflow_status": "active"
        }]}
        """
        Then we get OK response
        When we get "/planning/#planning._id#"
        Then we get existing resource
        """
        {"coverages": [{
            "coverage_id": "#COVERAGE_1_ID#",
            "planning": {
                "slugline": "test-cov-1",
                "g2_content_type": "text"
            },
            "assigned_to": {
                "assignment_id": "#ASSIGNMENT_1_ID#",
                "desk": "#desks._id#",
                "user": null,
                "coverage_provider": {
                    "qcode": "stringer",
                    "name": "Stringer"
                },
                "priority": 3
            },
            "news_coverage_status": {"qcode": "ncostat:int"},
            "workflow_status": "active"
        }, {
            "coverage_id": "#COVERAGE_2_ID#",
            "planning": {
                "slugline": "test-cov-2",
                "g2_content_type": "text"
            },
            "assigned_to": {
                "assignment_id": "#ASSIGNMENT_2_ID#",
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#",
                "priority": 2
            },
            "news_coverage_status": {"qcode": "ncostat:int"},
            "workflow_status": "active"
        }]}
        """
        When we get "/assignments"
        Then we get list with 2 items
        """
        {"_items": [{
            "_id": "#ASSIGNMENT_1_ID#",
            "priority": 3,
            "assigned_to": {
                "desk": "#desks._id#",
                "user": null,
                "coverage_provider": {
                    "qcode": "stringer",
                    "name": "Stringer"
                }
            }
        },
        {
            "_id": "#ASSIGNMENT_2_ID#",
            "priority": 2,
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#CONTEXT_USER_ID#"
            }
        }]}
        """

    @auth
    @planning_cvs
    Scenario: Assignment reassign also update Planning autosave
        Given we have sessions "/sessions"
        When we post to "desks"
        """
        [{"name": "News", "content_expiry": 60, "members": [{"user": "#CONTEXT_USER_ID#"}]}]
        """
        Then we get OK response
        And we store "NEWS_DESK_ID" with value "#desks._id#" to context
        When we post to "planning"
        """
        [{
            "item_class": "item class value",
            "headline": "test headline",
            "slugline": "test slugline",
            "planning_date": "2016-01-02",
            "coverages": [{
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "headline": "test headline",
                    "slugline": "test slugline",
                    "g2_content_type" : "text"
                },
                "assigned_to": {
                    "desk": "#SPORTS_DESK_ID#",
                    "user": "#CONTEXT_USER_ID#",
                    "state": "assigned"
                },
                "workflow_status": "active"
            }]
        }]
        """
        Then we get OK response
        Then we store coverage id in "coverageId" from coverage 0
        Then we store assignment id in "assignmentId" from coverage 0
        When we post to "/planning/#planning._id#/lock"
        """
        {"lock_action": "edit"}
        """
        Then we get OK response
        When we post to "planning_autosave"
        """
        {
            "_id": "#planning._id#",
            "type": "planning",
            "item_class": "item class value",
            "headline": "test headline",
            "slugline": "test slugline",
            "planning_date": "2016-01-02",
            "coverages": [{
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "coverage_id": "#coverageId#",
                "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "headline": "test headline",
                    "slugline": "test slugline",
                    "g2_content_type" : "text"
                },
                "assigned_to": {
                    "desk": "#SPORTS_DESK_ID#",
                    "user": "#CONTEXT_USER_ID#",
                    "state": "assigned",
                    "assignment_id": "#assignmentId#"
                },
                "workflow_status": "active"
            }],
            "lock_user": "#CONTEXT_USER_ID#",
            "lock_session": "#SESSION_ID#",
            "lock_action": "edit",
            "lock_time": "#DATE#"
        }
        """
        Then we get OK response
        When we post to "/assignments/#assignmentId#/lock"
        """
        {"lock_action": "reassign"}
        """
        Then we get OK response
        When we patch "/assignments/#assignmentId#"
        """
        {"assigned_to": {
            "desk": "#NEWS_DESK_ID#",
            "user": "507f191e810c19729de87034"
        }}
        """
        Then we get OK response
        When we get "/planning_autosave/#planning._id#"
        Then we get existing resource
        """
        {"coverages": [{
            "coverage_id": "#coverageId#",
            "assigned_to": {
                "assignment_id": "#assignmentId#",
                "desk": "#NEWS_DESK_ID#",
                "user": "507f191e810c19729de87034"
            }
        }]}
        """

    @auth
    @planning_cvs
    Scenario: Assignments enhanced with Archive details
        When we post to "/archive" with success
        """
        [{
            "type": "text",
            "headline": "test headline",
            "slugline": "test slugline",
            "task": {
                "desk": "#desks._id#",
                "stage": "#desks.incoming_stage#"
            }
        }]
        """
        When we post to "/planning" with success
        """
        [{
            "item_class": "item class value",
            "slugline": "test slugline",
            "planning_date": "2016-01-02",
            "coverages": [{
                "news_coverage_status": {"qcode": "ncostat:int", "name": "coverage intended", "label": "Planned"},
                "planning": {
                    "ednote": "test coverage, I want 250 words",
                    "slugline": "test slugline"
                },
                "assigned_to": {
                    "desk": "#desks._id#",
                    "user": "#CONTEXT_USER_ID#"
                },
                "workflow_status": "active"
            }]
        }]
        """
        Then we store assignment id in "assignmentId" from coverage 0
        When we post to "assignments/link" with success
        """
        [{
            "assignment_id": "#assignmentId#",
            "item_id": "#archive._id#",
            "reassign": true
        }]
        """
        When we get "assignments"
        Then we get list with 1 items
        """
        {"_items": [{
            "_id": "#assignmentId#",
            "item_ids": ["#archive._id#"],
            "linked_items": [{
                "_id": "#archive._id#",
                "_type": "#archive._type#",
                "event_id": "#archive.event_id#",
                "body_html": "__no_value__"
            }]
        }]}
        """

    @auth
    @vocabularies
    @notification
    Scenario: Assignment notifications work for a coverage attached directly to an Event
        When we post to "users"
        """
        {
            "username": "event_assignee",
            "email": "event_assignee@example.com",
            "is_active": true,
            "sign_off": "abc",
            "user_preferences": {
                "email:notification": {"enabled": true},
                "email:notification:assignments": {"email": true}
            }
        }
        """
        Then we get OK response
        And we store "event_assignee" with value "#users._id#" to context
        When we patch "/desks/#desks._id#"
        """
        {"members": [{"user": "#CONTEXT_USER_ID#"}, {"user": "#event_assignee#"}]}
        """
        Then we get OK response
        When we post to "/events"
        """
        [
            {
                "guid": "event-with-direct-coverage",
                "name": "Event with direct coverage",
                "slugline": "event-with-direct-coverage",
                "dates": {
                    "start": "2050-01-02T10:00:00+0000",
                    "end": "2050-01-02T11:00:00+0000"
                },
                "coverages": [
                    {
                        "planning": {
                            "scheduled": "2050-01-02T10:00:00+0000",
                            "slugline": "event coverage",
                            "g2_content_type": "text"
                        },
                        "news_coverage_status": {
                            "qcode": "ncostat:int",
                            "name": "coverage intended",
                            "label": "Planned"
                        },
                        "workflow_status": "active",
                        "assigned_to": {
                            "desk": "#desks._id#",
                            "user": "#CONTEXT_USER_ID#"
                        }
                    }
                ]
            }
        ]
        """
        Then we get OK response
        Then we store assignment id in "event_assignment" from coverage 0
        When we get "/planning"
        Then we get list with 0 items
        When we reset notifications
        Given empty "activity"
        When we patch "/assignments/#event_assignment#"
        """
        {
            "assigned_to": {
                "desk": "#desks._id#",
                "user": "#event_assignee#"
            }
        }
        """
        Then we get OK response
        And we get 1 emails
        And we get emails
        """
        [{
            "recipients": "event_assignee@example.com",
            "subject": "Superdesk assignment: event coverage",
            "body": "Text coverage \"event coverage\" has been reassigned to you on desk (Sports)\n\nPlanning Item: event coverage\nAssignment ID:",
            "html": "Planning Item: event coverage<br>\nAssignment ID:"
        }]
        """
        And we get notifications
        """
        [{
            "event": "assignments:updated",
            "extra": {
                "planning": "#events._id#",
                "planning_type": "event",
                "assigned_user": "#event_assignee#"
            }
        }]
        """
        When we get "/activity"
        Then we get existing resource
        """
        {
            "_items": [
                {
                    "message": "{{coverage_type}} coverage \"{{slugline}}\" has been reassigned to you on desk ({{desk}})",
                    "recipients": [{"read": false, "user_id": "#event_assignee#"}]
                }
            ]
        }
        """
