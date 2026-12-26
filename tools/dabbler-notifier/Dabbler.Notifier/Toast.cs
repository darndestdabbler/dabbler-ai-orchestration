using Dabbler.Notifier.Core;
using Windows.Data.Xml.Dom;
using Windows.UI.Notifications;

namespace Dabbler.Notifier;

/// <summary>A Windows toast under Dabbler's name, and its entry in the notification center.</summary>
internal static class Toast
{
    /// <param name="entry">Its tag in the notification center: a toast with the tag of an earlier one takes its place.</param>
    public static void Show(string title, string body, string entry)
    {
        var content = new XmlDocument();
        // Silent, because the chime is played beside it.
        content.LoadXml("""<toast><visual><binding template="ToastGeneric"><text/><text/></binding></visual><audio silent="true"/></toast>""");
        var lines = content.GetElementsByTagName("text");
        lines[0].InnerText = title;
        lines[1].InnerText = body;
        ToastNotificationManager.CreateToastNotifier(AppIdentity.Id).Show(new ToastNotification(content) { Tag = entry });
    }
}
