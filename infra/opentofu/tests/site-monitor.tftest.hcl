mock_provider "aws" {
  mock_resource "aws_iam_role" {
    defaults = { arn = "arn:aws:iam::123456789012:role/mock" }
  }
  mock_resource "aws_iam_policy" {
    defaults = { arn = "arn:aws:iam::123456789012:policy/mock" }
  }
  mock_resource "aws_lambda_function" {
    defaults = { arn = "arn:aws:lambda:ap-northeast-1:123456789012:function:mock" }
  }
  mock_resource "aws_cloudwatch_event_rule" {
    defaults = { arn = "arn:aws:events:ap-northeast-1:123456789012:rule/mock" }
  }
  mock_resource "aws_sns_topic" {
    defaults = { arn = "arn:aws:sns:ap-northeast-1:123456789012:mock" }
  }
}
mock_provider "aws" {
  alias = "singapore"
}
mock_provider "railway" {
  mock_resource "railway_project" {
    defaults = { id = "11111111-1111-4111-8111-111111111111" }
  }
  mock_resource "railway_environment" {
    defaults = { id = "11111111-1111-4111-8111-111111111111" }
  }
  mock_resource "railway_service" {
    defaults = { id = "11111111-1111-4111-8111-111111111111" }
  }
}

variables {
  environment = "development"
}

run "disabled" {
  command = plan
  assert {
    condition     = length(aws_sns_topic.site) == 0 && length(aws_cloudwatch_metric_alarm.site) == 0 && length(aws_lambda_function.security) == 0
    error_message = "未設定時は監視を追加しません。"
  }
}

run "health_only" {
  command = plan
  variables {
    site_monitor_slack = { slack_team_id = "T12345678", slack_channel_id = "C12345678", health_enabled = true }
    security_monitor   = { archive_key = "tku/security-monitor/test.zip", enabled = false }
  }
  assert {
    condition = (
      length(aws_cloudwatch_metric_alarm.site) == 1 &&
      !aws_cloudwatch_metric_alarm.site["health"].actions_enabled &&
      aws_cloudwatch_metric_alarm.site["health"].treat_missing_data == "ignore" &&
      aws_cloudwatch_metric_alarm.site["health"].dimensions.FunctionName == "tku-health-check" &&
      length(aws_cloudwatch_event_rule.security) == 0 &&
      aws_cloudwatch_event_rule.lambda_schedule["health_check"].schedule_expression == "cron(0 21-23,0-11/1 * * ? *)"
    )
    error_message = "毎時確認だけを準備し、時間外の欠測で復旧させません。"
  }
}

run "both" {
  command = plan
  variables {
    environment        = "production"
    site_monitor_slack = { slack_team_id = "T12345678", slack_channel_id = "C12345678", health_enabled = true, health_actions = true, probe_actions = true }
    security_monitor   = { archive_key = "tku/security-monitor/test.zip", enabled = true }
  }
  assert {
    condition = (
      length(aws_cloudwatch_metric_alarm.site) == 3 &&
      length(aws_lambda_function.security) == 1 &&
      aws_cloudwatch_event_rule.security["probe"].schedule_expression == "rate(1 minute)" &&
      aws_cloudwatch_metric_alarm.site["probe"].treat_missing_data == "ignore" &&
      aws_cloudwatch_metric_alarm.site["probe"].metric_name == "Errors" &&
      aws_cloudwatch_metric_alarm.site["missing"].metric_name == "Invocations" &&
      aws_cloudwatch_metric_alarm.site["missing"].evaluation_periods == 3 &&
      aws_cloudwatch_metric_alarm.site["missing"].treat_missing_data == "breaching" &&
      alltrue([for alarm in aws_cloudwatch_metric_alarm.site : alarm.actions_enabled && length(alarm.alarm_actions) == 1 && length(alarm.ok_actions) == 1])
    )
    error_message = "障害・復旧は各1経路。実行再開と正常応答を区別します。"
  }
}
