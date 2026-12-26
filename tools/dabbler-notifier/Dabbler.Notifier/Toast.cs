using Dabbler.Notifier.Core;
using Windows.Data.Xml.Dom;
using Windows.UI.Notifications;

namespace Dabbler.Notifier;

/// <summary>A notice as a Windows toast, and as its session's entry in the notification center.</summary>
internal static class Toast
{
    public static void Show(DesktopNotice notice)
    {
        var content = new XmlDocument();
        // Silent, because the chime is played beside it.
        content.LoadXml("""<toast><visual><binding template="ToastGeneric"><text/><text/></binding></visual><audio silent="true"/></toast>""");
        var lines = content.GetElementsByTagName("text");
        lines[0].InnerText = notice.Title;
        lines[1].InnerText = notice.Body;
        // A toast with the tag of an earlier one takes its place.
        ToastNotificationManager.CreateToastNotifier(AppIdentity.Id).Show(new ToastNotification(content) { Tag = notice.Entry });
    }
}
