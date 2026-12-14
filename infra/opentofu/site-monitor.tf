# null のままでは通知経路もアラームも作らない。
variable "site_monitor_slack" {
  type = object({
    slack_team_id    = string
    slack_channel_id = string
    health_enabled   = optional(bool, false)
    health_actions   = optional(bool, false)
    probe_actions    = optional(bool, false)
  })
  default = null
  validation {
    condition = var.site_monitor_slack == null ? true : (
      can(regex("^T[A-Z0-9]{8,}$", var.site_monitor_slack.slack_team_id)) &&
      can(regex("^[CG][A-Z0-9]{8,}$", var.site_monitor_slack.slack_channel_id))
    )
    error_message = "SlackのワークスペースIDとチャンネルIDを指定してください。"
  }
}

locals {
  site_count  = var.site_monitor_slack == null ? 0 : 1
  site_prefix = "tku-site-${var.environment}"
  site_alarms = merge(
    try(var.site_monitor_slack.health_enabled, false) ? {
      health = "API・DBの毎時確認"
    } : {},
    length(local.security_schedule) > 0 && local.site_count > 0 ? {
      probe   = "監査・配信の稼働確認"
      missing = "監視の実行欠測（OKは実行再開のみ。正常性はprobeで確認）"
    } : {}
  )
}

data "aws_caller_identity" "site" {
  count = local.site_count
}

resource "aws_sns_topic" "site" {
  count = local.site_count
  name  = local.site_prefix
}

resource "aws_sns_topic_policy" "site" {
  count = local.site_count
  arn   = aws_sns_topic.site[0].arn
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "cloudwatch.amazonaws.com" }
      Action    = "sns:Publish"
      Resource  = aws_sns_topic.site[0].arn
      Condition = {
        ArnEquals = {
          "aws:SourceArn" = [for name in ["health", "probe", "missing"] :
            "arn:aws:cloudwatch:${var.aws_region}:${data.aws_caller_identity.site[0].account_id}:alarm:${local.site_prefix}-${name}"
          ]
        }
      }
    }]
  })
}

resource "aws_iam_role" "site" {
  count = local.site_count
  name  = local.site_prefix
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "chatbot.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

# チャンネルロールに操作権限を付与せず、個人ロールのコマンドも拒否する。
resource "aws_iam_policy" "site_no_commands" {
  count = local.site_count
  name  = "${local.site_prefix}-no-commands"
  policy = jsonencode({
    Version   = "2012-10-17"
    Statement = [{ Effect = "Deny", Action = "*", Resource = "*" }]
  })
}

resource "aws_chatbot_slack_channel_configuration" "site" {
  count                       = local.site_count
  configuration_name          = local.site_prefix
  slack_team_id               = var.site_monitor_slack.slack_team_id
  slack_channel_id            = var.site_monitor_slack.slack_channel_id
  iam_role_arn                = aws_iam_role.site[0].arn
  guardrail_policy_arns       = [aws_iam_policy.site_no_commands[0].arn]
  user_authorization_required = true
  sns_topic_arns              = [aws_sns_topic.site[0].arn]
  logging_level               = "ERROR"
  depends_on                  = [aws_sns_topic_policy.site]
}

resource "aws_cloudwatch_metric_alarm" "site" {
  for_each          = local.site_alarms
  alarm_name        = "${local.site_prefix}-${each.key}"
  alarm_description = "${var.environment} ${each.value}"
  namespace         = "AWS/Lambda"
  metric_name       = each.key == "missing" ? "Invocations" : "Errors"
  dimensions = {
    FunctionName = each.key == "health" ? aws_lambda_function.scheduled["health_check"].function_name : aws_lambda_function.security["probe"].function_name
  }
  statistic           = "Sum"
  period              = 60
  evaluation_periods  = each.key == "missing" ? 3 : 1
  threshold           = 1
  comparison_operator = each.key == "missing" ? "LessThanThreshold" : "GreaterThanOrEqualToThreshold"
  # 実行のない時間帯に Errors の ALARM を OK に変えない。
  treat_missing_data = each.key == "missing" ? "breaching" : "ignore"
  actions_enabled    = each.key == "health" ? var.site_monitor_slack.health_actions : var.site_monitor_slack.probe_actions
  alarm_actions      = [aws_sns_topic.site[0].arn]
  ok_actions         = [aws_sns_topic.site[0].arn]
  depends_on         = [aws_chatbot_slack_channel_configuration.site]
}
