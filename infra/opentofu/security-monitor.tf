# 未指定時は既存の死活監視・費用・配備内容を変更しない。
variable "security_monitor" {
  type = object({
    archive_key        = string
    operator_topic_arn = string
    enabled            = bool
  })
  default = null
  validation {
    condition = var.security_monitor == null ? true : (
      startswith(var.security_monitor.archive_key, "tku/security-monitor/") &&
      can(regex("^arn:aws:sns:[^:]+:[0-9]{12}:.+$", var.security_monitor.operator_topic_arn))
    )
    error_message = "監視専用アーカイブと別経路の運用SNSトピックが必要です。"
  }
}

locals {
  security_jobs     = var.security_monitor == null ? toset([]) : toset(["probe", "notify"])
  security_schedule = try(var.security_monitor.enabled, false) ? toset(["probe"]) : toset([])
  security_alarms   = try(var.security_monitor.enabled, false) ? toset(["probe", "missing", "notify"]) : toset([])
}

resource "aws_lambda_function" "security" {
  for_each      = local.security_jobs
  function_name = "tku-security-${var.environment}-${each.key}"
  handler       = "index.${each.key}"
  runtime       = "nodejs24.x"
  role          = aws_iam_role.lambda["health_check"].arn
  s3_bucket     = aws_s3_bucket.lambda_archive["health_check"].id
  s3_key        = var.security_monitor.archive_key
  timeout       = 15
  memory_size   = 128
  lifecycle {
    # 認証情報は配備後に各関数へ個別設定する。state の閲覧権限も制限する。
    ignore_changes = [environment]
  }
}

resource "aws_cloudwatch_event_rule" "security" {
  for_each            = local.security_schedule
  name                = "tku-security-${var.environment}"
  schedule_expression = "rate(1 minute)"
}
resource "aws_lambda_permission" "security_schedule" {
  for_each      = local.security_schedule
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.security[each.key].function_name
  principal     = "events.amazonaws.com"
  source_arn    = aws_cloudwatch_event_rule.security[each.key].arn
}
resource "aws_cloudwatch_event_target" "security" {
  for_each   = local.security_schedule
  arn        = aws_lambda_function.security[each.key].arn
  rule       = aws_cloudwatch_event_rule.security[each.key].name
  depends_on = [aws_lambda_permission.security_schedule]
}

resource "aws_cloudwatch_metric_alarm" "security" {
  for_each            = local.security_alarms
  alarm_name          = "tku-security-${var.environment}-${each.key}"
  namespace           = "AWS/Lambda"
  metric_name         = each.key == "missing" ? "Invocations" : "Errors"
  dimensions          = { FunctionName = aws_lambda_function.security[each.key == "missing" ? "probe" : each.key].function_name }
  statistic           = "Sum"
  period              = 60
  evaluation_periods  = each.key == "missing" ? 3 : 1
  threshold           = 1
  comparison_operator = each.key == "missing" ? "LessThanThreshold" : "GreaterThanOrEqualToThreshold"
  treat_missing_data  = each.key == "missing" ? "breaching" : "notBreaching"
  alarm_actions       = each.key == "notify" ? [var.security_monitor.operator_topic_arn] : [aws_lambda_function.security["notify"].arn, var.security_monitor.operator_topic_arn]
  ok_actions          = each.key == "notify" ? [var.security_monitor.operator_topic_arn] : [aws_lambda_function.security["notify"].arn, var.security_monitor.operator_topic_arn]
}
resource "aws_lambda_permission" "security_alarm" {
  for_each      = setsubtract(local.security_alarms, toset(["notify"]))
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.security["notify"].function_name
  principal     = "lambda.alarms.cloudwatch.amazonaws.com"
  source_arn    = aws_cloudwatch_metric_alarm.security[each.key].arn
}
